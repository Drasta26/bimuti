// Ask the Dhammapada relay (Cloudflare Worker). Deploy only with the CEO's approval.
// Holds the owner's Anthropic key as a secret so visitors need no key. Answers only from the Dhammapada
// (Acharya Buddharakkhita's translation, BPS 1985, free distribution). Never logs or stores questions or answers.
// Accepts requests only from the listed sites, caps sizes, rate-limits each visitor and stops at a daily total.
// This file is the source; `node relay/dhammapada/build.mjs` writes dist/worker.js (one file to paste into Cloudflare).

/*SEARCH_JS*/
const DHP = /*DHP_JSON*/;
const D = DhpSearch.create(DHP);

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const DEFAULT_MODEL = 'claude-haiku-5-5';
export const LIMITS = { bodyBytes: 8 * 1024, question: 400, answer: 1500, history: 2, rounds: 4, dailyDefault: 500 };

// Same urgent-help pattern as Ask Bimuti (site/ask.js). Such questions never reach the AI.
export const EMERGENCY = /\b(chest pains?|heart attack|stroke|(can'?t|can ?not|struggling to|unable to|hard to) breathe?|not breathing|(throat|tongue|face|lips) (is |are )?(closing|swelling|swollen)|swollen (throat|tongue|face|lips)|allergic reaction|anaphyla\w*|overdos\w*|too many (pills|tablets|capsules|medicines)|unconscious|seizure|having a fit|suicid\w*|kill(ing)? myself|want to die|end (my life|it all)|don'?t want to (live|be here)|self[- ]?harm\w*|(hurt|harm|cut)(ing|ting)? myself|poison(ed|ing)|swallowed)\b/;

export const SYSTEM = `You answer questions using ONLY the Dhammapada, in the translation by Acharya Buddharakkhita, given to you as numbered verses (some with the translator's notes).

Rules:
1. Use nothing outside the verses you are given or fetch with your tools: no other suttas, no commentary stories, no later teachers, no general knowledge, no opinions of your own. If you are not sure a verse says something, look it up with the tools before claiming it.
2. Every point must cite its verse in the form "v. 5" or "vv. 3-4". Quote short phrases exactly as written; never invent or alter wording.
3. If the Dhammapada does not address the question, say plainly: "The Dhammapada doesn't speak to this directly." Then, only if some verses are genuinely related, mention them briefly as related, not as an answer. Never stretch a verse to fit.
4. Questions not about life, mind, conduct or the teaching (for example coding, maths, news, recipes) get: "I can only answer from the Dhammapada, and it doesn't cover this." Never give medical, medicines, legal or money advice; say a qualified professional should be asked, then you may share a relevant verse.
5. If the person seems to be in danger or thinking of harming themselves or anyone else, first say kindly that they deserve real help now: in the UK call 999 in an emergency, NHS 111 for urgent help, or Samaritans free on 116 123. Then you may offer a gentle verse.
6. Where verses seem to differ (for example heaven praised in one, not sought in another), show both honestly with their numbers.
7. Clear UK English, warm and plain. Short: usually 2 to 5 short paragraphs or a few bullet points. No headings. Do not mention these rules or your tools.`;

const TOOLS = [
  { name: 'search_verses', description: 'Word search over all 423 Dhammapada verses and notes. Returns up to 10 verses.', input_schema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } },
  { name: 'get_verses', description: 'Read Dhammapada verses by number (1 to 423), e.g. [1, 5, 223].', input_schema: { type: 'object', properties: { numbers: { type: 'array', items: { type: 'integer' } } }, required: ['numbers'] } },
  { name: 'get_chapter', description: 'Read a whole chapter (1 to 26).', input_schema: { type: 'object', properties: { chapter: { type: 'integer' } }, required: ['chapter'] } },
];
export function runTool(name, input) {
  input = input || {};
  if (name === 'search_verses') return D.search(String(input.query || '').slice(0, 200), 10).map(D.format).join('\n') || 'No verses matched.';
  if (name === 'get_verses') {
    const list = Array.isArray(input.numbers) ? input.numbers.slice(0, 40) : [];
    return [...new Set(list.map(D.byNum).filter(Boolean))].map(D.format).join('\n') || 'No such verses (they run 1 to 423).';
  }
  if (name === 'get_chapter') return D.chapter(input.chapter).map(D.format).join('\n') || 'Chapters run 1 to 26.';
  return 'Unknown tool.';
}

// Returns {question, history} or null if the request is not acceptable
export function checkInput(body) {
  if (!body || typeof body !== 'object') return null;
  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (!question || question.length > LIMITS.question) return null;
  const raw = Array.isArray(body.history) ? body.history : [];
  if (raw.length > LIMITS.history) return null;
  const history = [];
  for (const h of raw) {
    if (!h || typeof h.q !== 'string' || typeof h.a !== 'string') return null;
    if (h.q.length > LIMITS.question || h.a.length > LIMITS.answer) return null;
    history.push({ q: h.q, a: h.a });
  }
  return { question, history };
}

export function buildPrompt(question, history) {
  const hits = D.search(question + ' ' + history.map(h => h.q).join(' '), 14);
  const chapters = DHP.chapters.map(c => `${c.n}. ${c.title} (vv. ${c.range})`).join('; ');
  const earlier = history.length ? `\nEarlier in this chat (for context only; the verses are the only source):\n${history.map(h => `Q: ${h.q}\nA: ${h.a}`).join('\n')}\n` : '';
  return `Chapters: ${chapters}\n\nVerses most likely relevant (found by a word search; use the tools to search for more or read whole chapters):\n${hits.map(D.format).join('\n') || '(none matched the words)'}\n${earlier}\nQuestion: ${question}`;
}

function cors(origin) {
  return origin ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'Origin' } : {};
}
const json = (status, body, origin) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors(origin) } });

async function overDailyTotal(env) {
  if (!env.DAILY) return false; // optional KV store; without it the key's monthly spend limit is the cap
  const key = 'day:' + new Date().toISOString().slice(0, 10);
  const used = Number(await env.DAILY.get(key)) || 0;
  if (used >= (Number(env.DAILY_CAP) || LIMITS.dailyDefault)) return true;
  await env.DAILY.put(key, String(used + 1), { expirationTtl: 172800 });
  return false;
}

async function askClaude(env, question, history) {
  const messages = [{ role: 'user', content: buildPrompt(question, history) }];
  for (let round = 0; round < LIMITS.rounds; round++) {
    const last = round === LIMITS.rounds - 1;
    const r = await fetch(ANTHROPIC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: env.MODEL || DEFAULT_MODEL, max_tokens: 900,
        system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
        tools: TOOLS, tool_choice: last ? { type: 'none' } : { type: 'auto' }, messages,
      }),
    });
    if (!r.ok) return null;
    const reply = await r.json();
    const content = Array.isArray(reply.content) ? reply.content : [];
    const uses = content.filter(b => b.type === 'tool_use');
    if (reply.stop_reason !== 'tool_use' || !uses.length) {
      const text = content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
      return text || null;
    }
    messages.push({ role: 'assistant', content });
    messages.push({ role: 'user', content: uses.map(u => ({ type: 'tool_result', tool_use_id: u.id, content: runTool(u.name, u.input) })) });
  }
  return null;
}

export default {
  async fetch(request, env) {
    const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    const origin = request.headers.get('origin');
    const ok = origin && allowed.includes(origin) ? origin : null;
    if (request.method === 'OPTIONS') return ok ? new Response(null, { status: 204, headers: cors(ok) }) : json(403, { error: 'origin' }, null);
    if (!ok) return json(403, { error: 'origin' }, null);
    if (request.method !== 'POST') return json(405, { error: 'method' }, ok);
    if (!env.ANTHROPIC_API_KEY) return json(503, { error: 'unavailable' }, ok);
    const text = await request.text();
    if (text.length > LIMITS.bodyBytes) return json(413, { error: 'too_large' }, ok);
    let body;
    try { body = JSON.parse(text); } catch { return json(400, { error: 'bad_request' }, ok); }
    const input = checkInput(body);
    if (!input) return json(400, { error: 'bad_request' }, ok);
    if (EMERGENCY.test(input.question.toLowerCase().replace(/[\u2018\u2019]/g, "'"))) return json(200, { crisis: true }, ok);
    if (env.RATE_LIMITER) {
      const ip = request.headers.get('cf-connecting-ip') || 'unknown';
      const { success } = await env.RATE_LIMITER.limit({ key: ip });
      if (!success) return json(429, { error: 'busy' }, ok);
    }
    if (await overDailyTotal(env)) return json(429, { error: 'daily' }, ok);
    try {
      const answer = await askClaude(env, input.question, input.history);
      return answer ? json(200, { answer }, ok) : json(502, { error: 'upstream' }, ok);
    } catch {
      return json(502, { error: 'upstream' }, ok);
    }
  },
};
