// Dhammapada verse search, shared by the page (site/dhammapada/app.js) and the relay (relay/dhammapada).
// Plain word search (BM25) with a few everyday synonyms. No AI, nothing sent anywhere.
(function (root) {
  'use strict';
  const STOP = new Set(('a an and are as at be but by do does for from how i in is it me my of on or so that the this to was what when ' +
    'where which who why will with you your there their they them he him his one ones should would can could about into than then those ' +
    'these let not no yet all its say says said tell teach teaches dhammapada buddha').split(' '));
  const SYN = {
    angry: 'anger', hate: 'hatred', hating: 'hatred', die: 'death', dying: 'death', dead: 'death', desire: 'craving', want: 'craving',
    greed: 'craving', afraid: 'fear', happy: 'happiness', joy: 'happiness', friend: 'companion', friends: 'companion',
    companions: 'companion', meditate: 'meditation', meditating: 'meditative', nirvana: 'nibbana', karma: 'deed', kamma: 'deed',
    action: 'deed', actions: 'deed', deeds: 'deed', kill: 'violence', killing: 'violence', harm: 'violence', sad: 'grief',
    sorrow: 'grief', suffer: 'suffering', pain: 'suffering', lazy: 'heedless', laziness: 'heedlessness', mindful: 'heedful',
    mindfulness: 'heedfulness', love: 'affection', attached: 'attachment', lie: 'liar', lying: 'liar', lies: 'liar',
    truthful: 'truth', parents: 'mother', ageing: 'age', aging: 'age', old: 'age',
  };
  const stem = w => { w = SYN[w] || w; return w.length > 5 ? w.replace(/(ness|ful|less|ing|edly|ed|ly|es|s)$/, '') : w.replace(/s$/, ''); };
  const toks = t => (String(t).toLowerCase().normalize('NFKD').replace(/[^\p{L}\s]/gu, ' ').match(/\p{L}+/gu) || [])
    .filter(w => !STOP.has(w) && w.length > 2).map(stem);

  function create(data) {
    const verses = data.verses, chapters = data.chapters;
    const docs = verses.map(v => {
      const tf = {}, ws = toks(v.t + ' ' + chapters[v.c - 1].title + (v.n ? ' ' + v.n : ''));
      ws.forEach(w => { tf[w] = (tf[w] || 0) + 1; });
      return { v, tf, len: ws.length };
    });
    const df = {};
    docs.forEach(d => Object.keys(d.tf).forEach(w => { df[w] = (df[w] || 0) + 1; }));
    const avg = docs.reduce((s, d) => s + d.len, 0) / docs.length, N = docs.length;

    function search(q, k = 12) {
      const qs = [...new Set(toks(q))];
      return docs.map(d => {
        let s = 0;
        for (const w of qs) {
          const f = d.tf[w];
          if (!f) continue;
          const idf = Math.log(1 + (N - df[w] + 0.5) / (df[w] + 0.5));
          s += idf * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * d.len / avg));
        }
        return [s, d.v];
      }).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, k).map(x => x[1]);
    }
    // The verse entry holding verse number n (some entries hold several, e.g. 138-140)
    function byNum(n) {
      n = Number(n);
      return verses.find(v => { const [a, b] = v.v.split('-').map(Number); return n >= a && n <= (b || a); }) || null;
    }
    const format = v => `v. ${v.v} (Ch. ${v.c}, ${chapters[v.c - 1].title}): ${v.t}${v.n ? `\n  Translator's note: ${v.n}` : ''}`;
    const chapter = n => verses.filter(v => v.c === Number(n));
    return { search, byNum, format, chapter, verses, chapters };
  }

  const api = { create, toks };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DhpSearch = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
