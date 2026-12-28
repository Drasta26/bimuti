# Bimuti

Home page for Bimuti apps. **Your app. Your data. Your choice.**

Bimuti comes from *vimukti* (विमुक्ति): freedom.

- `site/` is the whole website: plain HTML and CSS, plus four tiny scripts (`share.js` for the Share button, `beta-gate.js` for the PeMA and PillPal beta code, `motion.js` for the gentle background depth, `ask.js` for Ask Bimuti AI). No cookies, trackers, outside scripts or fonts.
- `site/share.png` is the link preview image shown when the page is shared; `site/404.html` is the friendly "page not found" page.
- Works on one screen from 320x568 phones up to desktop; always uses the light theme; respects larger text and reduced motion.
- Security headers (HSTS, nosniff, no framing, no-referrer, Permissions-Policy) are added by a Cloudflare response-header rule for bimuti.com, www and rentuk, with traffic proxied through Cloudflare (SSL Full strict, TLS 1.2+). `site/_headers` is kept as a record of the same list; GitHub Pages itself ignores it. Each page also sets its own Content Security Policy.
- `site/privacy.html` is the plain-English privacy page; `site/about.html` is the founder page, opened from the person icon in the header; `site/sitemap.xml`, `site/robots.txt` and `site/manifest.webmanifest` help search engines and phones.
- `site/beta-gate.js` checks the PeMA and PillPal beta code on the visitor's device (a light gate for testers, not security).
- `site/ask.js` is Ask Bimuti AI: ready-made answers matched on the visitor's device. No AI model, no API key, nothing sent. Update its answers when an app changes, then run `node ask.test.js`. Spoken answers are recordings in `site/voice/`, made in ElevenLabs with an AI copy of Drasta's voice; record an answer again when its text changes. The recordings are then slowed 7% and lowered about 3.5% (ffmpeg `rubberband=tempo=0.93:pitch=0.965:formant=preserved`, plus +2 dB at 140 Hz), at Drasta's request.
- `site/dhammapada/` is Ask the Dhammapada: questions answered only from the Dhammapada's 423 verses (Acharya Buddharakkhita's translation, BPS 1985, free distribution), each verse named. Answers come through `relay/dhammapada/` (a Cloudflare Worker holding the Claude key; see its README). Until the relay is deployed, the page shows the closest matching verses. Its tests: `cd relay/dhammapada && node build.mjs && node --test worker.test.mjs`.
- Each app lives on its own sub-address (for example `rentuk.bimuti.com`), so each app's on-device data stays separate.

Licence: MIT.
