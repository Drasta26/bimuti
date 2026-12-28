# Ask the Dhammapada relay

Lets the page at bimuti.com/dhammapada/ answer questions with Claude without visitors entering a key. The owner's Anthropic key is a Cloudflare secret: never in the page, this repository or the browser. Same pattern as the PeMA relay.

**Status:** the Worker `dhammapada-relay` deploys itself from this folder whenever `main` changes (Cloudflare Workers Builds, set up 28 Dec 2026). It answers only once the owner adds the secret `ANTHROPIC_API_KEY`; until then the page shows the verses that best match each question.

## What it does
- Accepts requests only from the sites in `ALLOWED_ORIGINS`.
- Takes `POST /` `{question, history}`: question up to 400 characters, up to 2 earlier `{q, a}` turns (answer up to 1,500 characters). Body up to 8 KB.
- Finds the likely verses itself (the same word search as the page, `site/dhammapada/search.js`), sends them with fixed rules to Claude (`claude-haiku-5-5`), and lets Claude look up more verses with three tools: search, verses by number, whole chapter. At most 4 rounds. Claude only ever sees Dhammapada text.
- The rules (`SYSTEM` in `worker.src.js`): answer only from the verses, cite every point as "v. N", say plainly when the Dhammapada doesn't cover something, no medical, legal or money advice, point anyone at risk to 999, NHS 111 or Samaritans 116 123.
- Urgent-help questions (same pattern as Ask Bimuti) are never sent to the AI; the page shows 999, 111 and Samaritans.
- About 10 questions a minute per visitor; optional daily total for everyone (`DAILY_CAP`, default 500, needs a KV store named `DAILY`).
- Never logs or stores questions or answers. Upstream errors are reported without details.

The site check stops other websites, not scripts that fake the origin, so the monthly spend limit on the key is the real cost control.

## Deploying
1. Change `worker.src.js`, run `node relay/dhammapada/build.mjs` and the tests, and commit `dist/worker.js` too. Merging to `main` deploys it, with the variables and rate limit in `wrangler.toml`.
2. The owner adds the key once, himself: in the Anthropic Console, a key just for this relay with a monthly spend limit; then in Cloudflare, `dhammapada-relay` > Settings > Variables and secrets > Add, type Secret, name `ANTHROPIC_API_KEY`. Deploys keep it.
3. The Worker's address must match `RELAY` in `site/dhammapada/app.js` and `connect-src` in `site/dhammapada/index.html` (`https://dhammapada-relay.rentuk.workers.dev`).

## Tests
`cd relay/dhammapada && node build.mjs && node --test worker.test.mjs` (Anthropic is stubbed; no key, no network).
