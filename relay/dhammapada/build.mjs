// Builds relay/dhammapada/dist/worker.js: one file, no packages needed. Run: node relay/dhammapada/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const here = new URL('.', import.meta.url);
const site = new URL('../../site/dhammapada/', import.meta.url);
// search.js sets globalThis.DhpSearch when there is no module system, which is the case inside this bundle
const search = readFileSync(new URL('search.js', site), 'utf8').replace("typeof module === 'object' && module.exports", 'false');
const data = JSON.stringify(JSON.parse(readFileSync(new URL('dhp.json', site), 'utf8')));
const src = readFileSync(new URL('worker.src.js', here), 'utf8');
if (!src.includes('/*SEARCH_JS*/') || !src.includes('/*DHP_JSON*/')) throw new Error('placeholders missing');
const out = src.replace('/*SEARCH_JS*/', () => search + '\nconst DhpSearch = globalThis.DhpSearch;').replace('/*DHP_JSON*/', () => data);
mkdirSync(new URL('dist/', here), { recursive: true });
writeFileSync(new URL('dist/worker.js', here), out);
console.log(`dist/worker.js written (${Math.round(out.length / 1024)} KB)`);
