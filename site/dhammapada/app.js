// Ask the Dhammapada: chat and reader. Answers come from the Dhammapada relay (relay/dhammapada), which holds
// the Claude key. If the relay can't be reached, the page shows the verses that best match the question instead.
// The chat is kept in memory only: nothing is saved on the device or anywhere else.
(function () {
  'use strict';
  const RELAY = 'https://dhammapada-relay.rentuk.workers.dev/';
  const $ = id => document.getElementById(id);
  const STARTERS = ['How should I deal with anger?', 'What does it teach about the mind?', 'How is hatred overcome?',
    'What makes a good friend?', 'What is the path to Nibbana?', 'Why does craving cause suffering?'];
  let S = null, busy = false, relayDown = false;
  const msgs = []; // {role: 'user' | 'assistant', text}
  // Same pattern as the relay: checked here too, so help numbers show even when the relay is down.
  const EMERGENCY = /\b(chest pains?|heart attack|stroke|(can'?t|can ?not|struggling to|unable to|hard to) breathe?|not breathing|(throat|tongue|face|lips) (is |are )?(closing|swelling|swollen)|swollen (throat|tongue|face|lips)|allergic reaction|anaphyla\w*|overdos\w*|too many (pills|tablets|capsules|medicines)|unconscious|seizure|having a fit|suicid\w*|kill(ing)? myself|want to die|end (my life|it all)|don'?t want to (live|be here)|self[- ]?harm\w*|(hurt|harm|cut)(ing|ting)? myself|poison(ed|ing)|swallowed)\b/;

  // ---------- small helpers ----------
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const title = v => S.chapters[v.c - 1].title;
  function verseCard(v, hl) {
    const c = el('div', 'verse');
    c.append(el('b', null, v.v));
    const t = el('span');
    if (hl) markInto(t, v.t, hl); else t.textContent = v.t;
    c.append(t, el('small', null, `Chapter ${v.c}: ${title(v)}`));
    if (v.n) c.append(el('small', 'note', "Translator's note: " + v.n));
    return c;
  }
  function markInto(node, text, q) {
    const words = q.toLowerCase().split(/\s+/).filter(w => w.length > 2).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!words.length) { node.textContent = text; return; }
    const re = new RegExp('(' + words.join('|') + ')', 'gi');
    let last = 0, m;
    while ((m = re.exec(text))) { node.append(text.slice(last, m.index), el('mark', null, m[0])); last = m.index + m[0].length; }
    node.append(text.slice(last));
  }

  // ---------- answers: plain text in, safe DOM out, with tappable verse numbers ----------
  const REF = /\b(vv?\.|verses?)\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?/gi;
  function inline(node, text, cited) {
    text.split(/(\*\*[^*]+\*\*)/).forEach(part => {
      if (/^\*\*[^*]+\*\*$/.test(part)) { node.append(el('strong', null, part.slice(2, -2))); return; }
      let last = 0, m;
      REF.lastIndex = 0;
      while ((m = REF.exec(part))) {
        const a = +m[2], b = m[3] ? +m[3] : a;
        node.append(part.slice(last, m.index));
        if (a >= 1 && b <= 423 && b >= a && S.byNum(a)) {
          const btn = el('button', 'ref', m[0]);
          btn.type = 'button';
          btn.addEventListener('click', () => showVerses(a, b));
          node.append(btn);
          for (let n = a; n <= b; n++) { const x = S.byNum(n); if (x) cited.add(x); }
        } else node.append(m[0]);
        last = m.index + m[0].length;
      }
      node.append(part.slice(last));
    });
  }
  function renderAnswer(box, text) {
    box.replaceChildren();
    const cited = new Set();
    let ul = null;
    text.split('\n').forEach(line => {
      const s = line.trim();
      if (!s) { ul = null; return; }
      if (/^[-*•]\s+/.test(s)) {
        if (!ul) { ul = el('ul'); box.append(ul); }
        const li = el('li'); inline(li, s.replace(/^[-*•]\s+/, ''), cited); ul.append(li);
      } else { ul = null; const p = el('p'); inline(p, s.replace(/^#+\s*/, ''), cited); box.append(p); }
    });
    if (cited.size) {
      const d = el('details', 'cited');
      d.append(el('summary', null, `Read the ${cited.size} verse${cited.size > 1 ? 's' : ''} cited`));
      [...cited].sort((x, y) => parseInt(x.v, 10) - parseInt(y.v, 10)).forEach(v => d.append(verseCard(v)));
      box.append(d);
    }
  }
  function showVerses(a, b) {
    const pop = $('pop');
    pop.replaceChildren();
    const x = el('button', 'x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', 'Close');
    x.addEventListener('click', () => { pop.hidden = true; });
    pop.append(x);
    const seen = new Set();
    for (let n = a; n <= b; n++) {
      const v = S.byNum(n);
      if (v && !seen.has(v)) { seen.add(v); const c = verseCard(v); c.className = 'item'; pop.append(c); }
    }
    pop.hidden = false;
    x.focus();
  }
  function helpBox(box) {
    box.replaceChildren();
    const p = el('p', 'help');
    p.append('You deserve real help right now, from a person. If someone is in danger, call ', link('999', 'tel:999'),
      '. For urgent help, call NHS ', link('111', 'tel:111'), '. To talk to someone any time, Samaritans are free on ', link('116 123', 'tel:116123'), '.');
    box.append(p, el('p', 'hint', 'These numbers are for the UK.'));
  }
  const link = (text, href) => { const a = el('a', null, text); a.href = href; return a; };
  function closest(box, q, why) {
    const top = S.search(q, 6);
    box.replaceChildren(el('p', null, top.length ? why + ' Here are the verses closest to your question:'
      : why + ' No verse matched those words: try others, or browse in "Read the verses".'));
    top.forEach(v => box.append(verseCard(v)));
    return top.length ? 'Closest verses: ' + top.map(v => 'v. ' + v.v).join(', ') : 'No verse matched.';
  }

  // ---------- asking ----------
  async function ask(q) {
    q = q.trim().slice(0, 400);
    if (busy || !q || !S) return;
    busy = true; $('send').disabled = true;
    const history = [];
    for (let i = msgs.length - 2; i >= 0 && history.length < 2; i -= 2)
      if (msgs[i].role === 'user' && msgs[i + 1] && msgs[i + 1].role === 'assistant' && !msgs[i + 1].local)
        history.unshift({ q: msgs[i].text.slice(0, 400), a: msgs[i + 1].text.slice(0, 1500) });
    msgs.push({ role: 'user', text: q });
    $('log').append(el('div', 'msg me', q));
    $('starter').hidden = true;
    const box = el('div', 'msg bot');
    $('log').append(box);
    box.append(el('p', 'hint', 'Reading the verses…'));
    box.scrollIntoView({ block: 'nearest' });
    let reply = null, status = 0;
    if (EMERGENCY.test(q.toLowerCase().replace(/[\u2018\u2019]/g, "'"))) reply = { crisis: true };
    else if (!relayDown) {
      try {
        const r = await fetch(RELAY, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: q, history }) });
        status = r.status;
        reply = await r.json().catch(() => null);
      } catch { status = 0; }
    }
    if (reply && reply.crisis) { helpBox(box); msgs.push({ role: 'assistant', text: 'Help numbers shown.', local: true }); }
    else if (reply && typeof reply.answer === 'string') { renderAnswer(box, reply.answer); msgs.push({ role: 'assistant', text: reply.answer }); }
    else {
      if (status === 0 || status === 403 || status === 503 || status === 404) {
        relayDown = true;
        $('mode').textContent = 'AI answers are not available right now. You will get the closest matching verses instead.';
      }
      const why = status === 429 ? 'Lots of questions just now, so AI answers are paused for a moment.'
        : relayDown ? 'AI answers are not available right now.'
        : 'Something went wrong getting an answer.';
      msgs.push({ role: 'assistant', text: closest(box, q, why), local: true });
    }
    busy = false; $('send').disabled = false; $('q').focus();
  }

  // ---------- reader ----------
  function drawReader() {
    const q = $('find').value.trim(), list = $('verses');
    list.replaceChildren(); $('chap').replaceChildren();
    if (q.length > 1) {
      const ql = q.toLowerCase();
      let found = S.verses.filter(v => v.t.toLowerCase().includes(ql));
      if (!found.length) found = S.search(q, 20);
      $('chap').append(el('p', 'hint', `${found.length} verse${found.length === 1 ? '' : 's'} found`));
      found.forEach(v => list.append(verseCard(v, q)));
      return;
    }
    const c = S.chapters[(+$('sel').value || 1) - 1];
    $('chap').append(el('h2', null, `${c.n}. ${c.title}`));
    S.chapter(c.n).forEach(v => list.append(verseCard(v)));
  }

  // ---------- tabs (#ask, #read) ----------
  function route() {
    const t = location.hash === '#read' ? 'read' : 'ask';
    $('ask-view').hidden = t !== 'ask'; $('read-view').hidden = t !== 'read';
    $('tab-ask').toggleAttribute('aria-current', false); $('tab-read').toggleAttribute('aria-current', false);
    $(t === 'ask' ? 'tab-ask' : 'tab-read').setAttribute('aria-current', 'page');
  }

  // ---------- start ----------
  function start() {
    route();
    addEventListener('hashchange', route);
    addEventListener('keydown', e => { if (e.key === 'Escape') $('pop').hidden = true; });
    STARTERS.forEach(s => { const b = el('button', null, s); b.type = 'button'; b.addEventListener('click', () => ask(s)); $('starter').append(b); });
    const fit = () => { const t = $('q'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; };
    $('q').addEventListener('input', fit);
    $('q').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('f').requestSubmit(); } });
    $('f').addEventListener('submit', e => { e.preventDefault(); const q = $('q').value; $('q').value = ''; fit(); ask(q); });
    $('clear').addEventListener('click', () => { msgs.length = 0; $('log').replaceChildren(); $('starter').hidden = false; $('q').focus(); });
    $('find').addEventListener('input', () => S && drawReader());
    $('sel').addEventListener('change', () => { $('find').value = ''; drawReader(); });
    fetch('dhp.json').then(r => r.json()).then(data => {
      S = window.DhpSearch.create(data);
      $('sel').replaceChildren(...data.chapters.map(c => { const o = el('option', null, `${c.n}. ${c.title} (vv. ${c.range})`); o.value = c.n; return o; }));
      drawReader();
    }).catch(() => { $('verses').replaceChildren(el('p', null, 'The verses could not be loaded. Please reload the page.')); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
