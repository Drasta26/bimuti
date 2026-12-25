// Tests for the Ask the Dhammapada relay. Run: node relay/dhammapada/build.mjs && node --test relay/dhammapada/
// Anthropic is stubbed, so nothing reaches the network and no key is needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { checkInput, runTool, buildPrompt, LIMITS, SYSTEM } from './dist/worker.js';

const SITE = 'https://bimuti.com';
const env = { ANTHROPIC_API_KEY: 'test-not-real', ALLOWED_ORIGINS: `${SITE}, https://drasta26.github.io` };
const post = (body, origin = SITE) => new Request('https://relay.test/', { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body) });
function stub(...replies) {
  const calls = [];
  globalThis.fetch = async (_url, init) => {
    calls.push(JSON.parse(init.body));
    const r = replies[Math.min(calls.length - 1, replies.length - 1)];
    return new Response(JSON.stringify(r.body ?? r), { status: r.status ?? 200 });
  };
  return calls;
}
const textReply = t => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: t }] });

test('accepts a question with short history, rejects bad input', () => {
  assert.deepEqual(checkInput({ question: ' How do I deal with anger? ' }), { question: 'How do I deal with anger?', history: [] });
  assert.ok(checkInput({ question: 'more?', history: [{ q: 'a', a: 'b' }, { q: 'c', a: 'd' }] }));
  assert.equal(checkInput({ question: '' }), null);
  assert.equal(checkInput({ question: 'x'.repeat(LIMITS.question + 1) }), null);
  assert.equal(checkInput({ question: 'ok', history: [{ q: 'a', a: 'b' }, { q: 'a', a: 'b' }, { q: 'a', a: 'b' }] }), null);
  assert.equal(checkInput({ question: 'ok', history: [{ q: 'a', a: 'x'.repeat(LIMITS.answer + 1) }] }), null);
  assert.equal(checkInput('nope'), null);
});

test('refuses other websites, and answers preflight only for listed ones', async () => {
  assert.equal((await worker.fetch(post({ question: 'hi' }, 'https://evil.example'), env)).status, 403);
  const pre = await worker.fetch(new Request('https://relay.test/', { method: 'OPTIONS', headers: { origin: SITE } }), env);
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), SITE);
});

test('is unavailable until the key secret is set', async () => {
  assert.equal((await worker.fetch(post({ question: 'hi' }), { ALLOWED_ORIGINS: SITE })).status, 503);
});

test('urgent-help questions never reach the AI', async () => {
  const calls = stub(textReply('x'));
  for (const q of ['I want to die', 'I took an overdose', 'thinking about suicide']) {
    const res = await worker.fetch(post({ question: q }), env);
    assert.deepEqual(await res.json(), { crisis: true });
  }
  assert.equal(calls.length, 0);
});

test('answers from the Dhammapada with verses in the prompt and the fixed rules', async () => {
  const calls = stub(textReply('Overcome the angry by non-anger (v. 223).'));
  const res = await worker.fetch(post({ question: 'How should I deal with anger?' }), env);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { answer: 'Overcome the angry by non-anger (v. 223).' });
  assert.equal(calls[0].model, 'claude-haiku-5-5');
  assert.equal(calls[0].system[0].text, SYSTEM);
  assert.deepEqual(calls[0].system[0].cache_control, { type: 'ephemeral' });
  assert.match(calls[0].messages[0].content, /v\. 223 \(Ch\. 17, Anger\): Overcome the angry by non-anger/);
  assert.match(SYSTEM, /ONLY the Dhammapada/);
  assert.match(SYSTEM, /116 123/);
});

test('runs the verse tools Claude asks for, then returns its answer', async () => {
  const calls = stub(
    { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'get_verses', input: { numbers: [5, 139] } }] },
    textReply('Hatred is appeased by non-hatred (v. 5).'),
  );
  const res = await worker.fetch(post({ question: 'How is hatred overcome?' }), env);
  assert.deepEqual(await res.json(), { answer: 'Hatred is appeased by non-hatred (v. 5).' });
  const result = calls[1].messages[2].content[0];
  assert.equal(result.tool_use_id, 't1');
  assert.match(result.content, /v\. 5 .*Hatred is never appeased by hatred/);
  assert.match(result.content, /v\. 138-140 /);
});

test('stops tool use after a few rounds', async () => {
  const loop = { stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't', name: 'search_verses', input: { query: 'mind' } }] };
  const calls = stub(loop, loop, loop, textReply('Done (v. 1).'));
  const res = await worker.fetch(post({ question: 'mind?' }), env);
  assert.deepEqual(await res.json(), { answer: 'Done (v. 1).' });
  assert.equal(calls.length, LIMITS.rounds);
  assert.deepEqual(calls.at(-1).tool_choice, { type: 'none' });
});

test('tools only return Dhammapada text', () => {
  assert.match(runTool('get_chapter', { chapter: 17 }), /^v\. 221 /);
  assert.equal(runTool('get_verses', { numbers: [999] }), 'No such verses (they run 1 to 423).');
  assert.equal(runTool('get_chapter', { chapter: 40 }), 'Chapters run 1 to 26.');
  assert.equal(runTool('shell', {}), 'Unknown tool.');
});

test('every verse 1 to 423 can be found once', () => {
  for (let n = 1; n <= 423; n++) assert.notEqual(runTool('get_verses', { numbers: [n] }), 'No such verses (they run 1 to 423).', String(n));
  assert.match(buildPrompt('What is the path to Nibbana?', []), /Question: What is the path to Nibbana\?/);
});

test('reports upstream failures without details', async () => {
  stub({ status: 500, body: { error: { message: 'boom' } } });
  const res = await worker.fetch(post({ question: 'anger' }), env);
  assert.equal(res.status, 502);
  assert.deepEqual(await res.json(), { error: 'upstream' });
});

test('daily total and rate limit say busy', async () => {
  stub(textReply('ok (v. 1)'));
  const store = new Map([['day:' + new Date().toISOString().slice(0, 10), '500']]);
  const DAILY = { get: async k => store.get(k) ?? null, put: async (k, v) => store.set(k, v) };
  assert.deepEqual(await (await worker.fetch(post({ question: 'anger' }), { ...env, DAILY })).json(), { error: 'daily' });
  const RATE_LIMITER = { limit: async () => ({ success: false }) };
  assert.equal((await worker.fetch(post({ question: 'anger' }), { ...env, RATE_LIMITER })).status, 429);
});
