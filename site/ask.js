// Ask Bimuti AI: ready-made answers about Bimuti and its apps.
// Runs only on this device. Nothing typed here is sent or stored, and no AI model is called.
// Speaking uses the browser's own speech-to-text, which may send the sound to the browser's maker (see privacy.html).
// Spoken answers are recordings in site/voice/, made in advance with an AI copy of Drasta's own voice (ElevenLabs).
// If you change an answer's text, record it again: ask.test.js fails until you do.
// To change an answer, edit the text in TOPICS below. Facts come from this site and each app's own page.
(function () {
  'use strict';
  var EMAIL = 'contact@bimuti.com';
  var MAIL = [EMAIL, 'mailto:' + EMAIL];
  var RENT = ['Open RentUK', 'https://rentuk.bimuti.com/'];
  var GUIDES = ['Landlord checklists', 'https://rentuk.bimuti.com/guides/'];
  var PRIV = ['Privacy page', 'privacy.html'];
  var ABOUT = ['About Drasta', 'about.html'];

  // 1. Safety first: these are checked before any other answer.
  var EMERGENCY = /\b(chest pains?|heart attack|stroke|(can'?t|can ?not|struggling to|unable to|hard to) breathe?|not breathing|(throat|tongue|face|lips) (is |are )?(closing|swelling|swollen)|swollen (throat|tongue|face|lips)|allergic reaction|anaphyla\w*|overdos\w*|too many (pills|tablets|capsules|medicines)|unconscious|seizure|having a fit|suicid\w*|kill(ing)? myself|want to die|end (my life|it all)|don'?t want to (live|be here)|self[- ]?harm\w*|(hurt|harm|cut)(ing|ting)? myself|poison(ed|ing)|swallowed)\b/;
  var HEALTH = /\b(pregnan\w*|breastfeed\w*|dosage|(what|which|double|extra|missed|miss|skip|right|maximum|max|my) (a |my |the )?dose|how (much|many) .{0,25}\b(take|give)|(should|can|could|may|must|do) (i|we|he|she|they|you) (stop|start|keep|safely )?\s?(taking|take|mix|combine|halve|come off|switch (from|to|off|my)|change my (medicine|medication|tablets|pills|dose))(?! (a )?(look|backup|data))|stop(ping)? (taking )?my (medicine|medication|meds|tablets|pills)|side[- ]?effects?|interact(s|ions?)? with|symptoms?|diagnos\w*|treatment|cure|diabet\w*|blood (pressure|thinners?)|warfarin|cancer|(heart|kidney|liver) (condition|problem|disease)|illness|depress\w*|anxi\w*|panic attacks?|insomnia|bipolar|psychosis|schizophrenia|antidepressants?|antipsychotics?|safe to (take|give|mix)|(best|what|which) (medicine|medication|tablet|drug)s? (for|to|should|is best)|am i ill|unwell)\b/;

  // 2. Answers. Each has the words that find it, the text, and optional links.
  var TOPICS = {
    rentuk: { find: /\b(rent ?uk|landlords?|tenan\w*|rental|gas safety|eicr|epc|deposits?|evict\w*|letting)\b/,
      say: "RentUK is a free, private app for UK landlords. It tracks rent, repairs, documents and costs, reminds you about legal checks such as gas safety, EICR, EPC and deposit protection, and gives a simple tax estimate. It covers England, Wales, Scotland and Northern Ireland. No sign-up and no adverts, and your property data stays on your device. It is a simplified guide, not legal advice.", links: [RENT, GUIDES] },
    pema: { find: /\b(pe?m+a|peema|pima|mindful\w*|meditat\w*|breathing|om chanting|wind[- ]?down)\b/,
      say: "PeMA (Personalised Mindfulness Assistant) gives you a short guided meditation for how you feel, in Drasta's voice. Choose 5, 10 or 20 minutes. There is also a sleep wind-down, Om chanting, humming breath and a 60-second breathing reset. It is free with no sign-up, and your history stays on your device. PeMA is a mindfulness practice, not medical care. It is in beta, so it asks for a beta code." },
    pillpal: { find: /\b(pill?[ -]?pal+|pills? reminder|(medicines?|medication|tablets?) (reminder|record|app|tracker))\b/,
      say: "PillPal is a kind, private medicine reminder and record. Tick each dose, see when you took it, get reminders and a supply countdown. It is free with no sign-up, and your medicines stay on your phone. PillPal is not a medical device and does not give medical advice. It is part of MedMan and in beta, so it asks for a beta code." },
    medswitch: { find: /\bmed(s|icine|ication)?[ -]?switch\w*\b/,
      say: "MedSwitch is being built to support healthcare professionals with switches between mental health medicines. It is part of MedMan, Bimuti's medicines apps. It is still in progress, so it isn't open to use yet." },
    medswot: { find: /\bmed[ -]?swot\w*\b/, silent: true, // no recording yet
      say: "MedSwot is a free pharmacy game for students, trainees and pharmacists. Treat patients from the inside, check a daily shift of prescriptions, or work out which medicine is causing a problem. It was made with AI, for education and fun only, and may contain errors. It is part of MedMan. No sign-up and no adverts.", links: [['Open MedSwot', 'https://medswot.bimuti.com/']] },
    medman: { find: /\bmed[ -]?man\b/, silent: true, // the recording still says two apps
      say: "MedMan is Bimuti's family of medicines apps. It has three: PillPal, a medicine reminder and record (in beta), MedSwot, a pharmacy game, and MedSwitch, for switches between mental health medicines (in progress)." },
    killswitch: { find: /\bkill[ -]?switch\b/,
      say: "KillSwitch is an AI agent listed among Bimuti's projects on the founder page. This website has no more detail on it yet. Please email us to find out more.", links: [ABOUT, MAIL] },
    beta: { find: /\b(beta|codes?|testers?|early access)\b/,
      say: "PeMA and PillPal are in beta, so each asks for a 6-digit beta code when you open it from this page. To ask about joining the beta, please email us.", links: [MAIL] },
    privacy: { find: /\b(privacy|private|data|track\w*|cookies?|gdpr|secure|security|stored?|analytics|adverts?|ads)\b/,
      say: "This website has no cookies, trackers, adverts or accounts. What you type in this box stays on your device. If you speak, your browser turns it into text and may use its maker's service to do that. In our apps, what you enter stays on your device too, except in optional AI features (the RentUK chat, and PeMA's personalised sessions and Ask page). Those send the words you type through our small relay to Anthropic, the maker of Claude, to get an answer. The relay does not log or store them.", links: [PRIV] },
    human: { find: /\b(contact|e-?mail|human|person|someone|support|complain\w*|complaint|bug|broken|not working|doesn'?t work|problem|phone number|call you|feedback|help me)\b/,
      say: "I'm sorry if something isn't right. The best way to reach us is by email, and we use your address and message only to reply.", links: [MAIL] },
    founder: { find: /\b(founder|founded|owner|drasta|asta|prajapati|who (made|makes|built|runs|owns|created|is behind)|ceo|creator)\b/,
      say: "Bimuti was founded by Dr Asta Ratna Prajapati (Drasta), a pharmacist, researcher, AI builder and mindfulness guide with over 23 years making medicines safer. Drasta means \"observer\".", links: [ABOUT] },
    bot: { find: /\b(are you (a |an )?(real|human|ai|bot|robot|person|chatgpt|claude)|what are you|who are you|how do you work|is this (a |an )?(real|ai|bot|robot))\b/,
      say: "I'm Ask Bimuti AI, an automatic helper, not a person. I give ready-made answers from Bimuti's websites. I don't use a live AI model, so I can miss things. If I do, please email us.", links: [MAIL] },
    price: { find: /\b(free|cost\w*|price\w*|pay|paid|subscription|charge|how much)\b/,
      say: "RentUK, PeMA and PillPal are all free, with no sign-up. MedSwitch is still in progress." },
    source: { find: /\b(open[- ]?source|source code|github|licen[cs]e)\b/,
      say: "The code for this website is open source under the MIT licence.", links: [['See the code', 'https://github.com/Drasta26/bimuti']] },
    account: { find: /\b(sign[- ]?(up|in)|log ?in|accounts?|register|passwords?|install|download|app store|google play|iphone|android)\b/,
      say: "There is nothing to sign up for. RentUK, PeMA and PillPal open in your web browser, on a phone or computer." },
    meaning: { find: /\b(mean(s|ing)?|vimukti|name|mam)\b/,
      say: "Bimuti comes from vimukti (विमुक्ति), which means freedom. MAM stands for Medicines, AI and Mind, the three things our apps are about." },
    apps: { find: /\b(apps?|products?|services?|offer|make|bimuti|do you do)\b/,
      say: "Bimuti makes beautiful, useful and simple apps for medicines, AI and mind: RentUK for UK landlords, PeMA for mindfulness (beta), and MedMan for medicines, with PillPal (beta) and MedSwitch (in progress). Private, no trackers, transparent." },
    thanks: { find: /\b(thanks?|thank you|cheers|bye|goodbye|great|perfect)\b/, say: "You're very welcome. Thank you for asking." },
    hello: { find: /^(hi+|hello|hey|namaste|good (morning|afternoon|evening))\b/, say: "Hello, and welcome. What would you like to know about Bimuti or its apps?" }
  };
  // Named apps first, so "is PillPal free?" gets the PillPal answer.
  var ORDER = ['bot', 'medswitch', 'pillpal', 'medswot', 'medman', 'killswitch', 'rentuk', 'pema', 'beta', 'source', 'founder', 'human', 'privacy', 'price', 'account', 'meaning', 'apps', 'thanks', 'hello'];
  var APPS = ['medswitch', 'pillpal', 'medswot', 'medman', 'killswitch', 'rentuk', 'pema'];

  function answer(raw) {
    var q = raw.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
    if (EMERGENCY.test(q)) return { id: 'emergency', say: "This sounds urgent. If someone is in danger, call 999 now. For urgent medical help, call NHS 111 or visit 111.nhs.uk. If you are struggling and need to talk, Samaritans are free on 116 123, day or night.", links: [['Call 999', 'tel:999'], ['Call 111', 'tel:111'], ['Call Samaritans', 'tel:116123']] };
    if (HEALTH.test(q)) return { id: 'health', say: "I'm sorry, I can't give health or medicines advice. Please speak to your GP or a pharmacist. If it's urgent, call NHS 111, or 999 in an emergency. I'm happy to explain what any Bimuti app does." };
    var hits = ORDER.filter(function (id) { return TOPICS[id].find.test(q); });
    var apps = hits.filter(function (id) { return APPS.indexOf(id) > -1; });
    // Asked about privacy or the beta of one app: that topic's own answer is the useful one.
    if (apps.length === 1 && hits.indexOf('beta') > -1) return pick('beta');
    if (apps.length === 1 && hits.indexOf('privacy') > -1) return pick('privacy');
    if (apps.length === 1 && hits.indexOf('human') > -1) return pick('human');
    if (apps.length > 1 && hits.indexOf('medman') < 0) return { id: apps.join('+'), say: apps.map(function (id) { return TOPICS[id].say; }).join('\n\n'), links: apps.reduce(function (l, id) { return l.concat(TOPICS[id].links || []); }, []) };
    if (hits.length) return pick(hits[0]);
    return { id: 'none', say: "I'm sorry, I don't have an answer to that. I can only answer questions about Bimuti and its apps. Please email us and we'll be glad to help.", links: [MAIL] };
  }
  function pick(id) { return { id: id, say: TOPICS[id].say, links: TOPICS[id].links }; }

  if (typeof document === 'undefined') { module.exports = answer; return; } // used by ask.test.js only

  // 3. The chat window. Text is added as text only, never as HTML.
  var open = document.getElementById('ask-open');
  var dlg = document.getElementById('ask');
  if (!open || !dlg || typeof dlg.showModal !== 'function') return;
  var log = document.getElementById('ask-log');
  var form = document.getElementById('ask-form');
  var input = document.getElementById('ask-in');
  open.hidden = false;

  function el(tag, cls, text) { var e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; }
  function add(cls, text, links) {
    var m = el('div', 'ask-m ' + cls, text);
    if (links && links.length) {
      var row = el('div', 'ask-links');
      links.forEach(function (l) { var a = el('a', '', l[0]); a.href = l[1]; row.appendChild(a); });
      m.appendChild(row);
    }
    log.appendChild(m);
    return m;
  }

  // Spoken answers: one player, so only one answer is ever heard at a time.
  var player = new Audio();
  var playing = null; // { btn, queue }
  function label(btn, on) { btn.textContent = on ? '■ Stop' : '▶ Listen'; btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  function quiet() { if (playing) { label(playing.btn, false); playing = null; } player.pause(); }
  function next() {
    if (!playing) return;
    var id = playing.queue.shift();
    if (!id) { quiet(); return; }
    var mine = playing;
    player.muted = false;
    player.src = 'voice/' + id + '.mp3?v=4';
    player.play().catch(function () { if (playing === mine) quiet(); }); // blocked by the browser: the Listen button is still there
  }
  function listen(btn, id) { quiet(); playing = { btn: btn, queue: id.split('+') }; label(btn, true); next(); }
  player.addEventListener('ended', next);

  function ask(text, aloud) {
    quiet();
    var q = add('ask-u', text);
    var a = answer(text);
    var m = add('ask-a', a.say, a.links);
    if (a.id.split('+').some(function (id) { return TOPICS[id] && TOPICS[id].silent; })) { log.scrollTop = q.offsetTop - log.offsetTop - 8; return; }
    var btn = el('button', 'ask-listen');
    btn.type = 'button';
    label(btn, false);
    btn.addEventListener('click', function () { if (playing && playing.btn === btn) quiet(); else listen(btn, a.id); });
    m.appendChild(btn);
    if (aloud) listen(btn, a.id);
    log.scrollTop = q.offsetTop - log.offsetTop - 8; // show the question, then the start of its answer
  }
  var root = document.documentElement;
  var view = window.visualViewport;
  // Phones: keep the window exactly in the visible area, also when the keyboard is up.
  function fit() {
    if (!dlg.open || !view || view.scale > 1.01) return;
    dlg.style.setProperty('--ask-top', view.offsetTop + 'px');
    dlg.style.setProperty('--ask-height', view.height + 'px');
  }
  if (view) { view.addEventListener('resize', fit); view.addEventListener('scroll', fit); }
  open.addEventListener('click', function () {
    dlg.showModal();
    root.classList.add('ask-lock');
    fit();
    // Touch screens: don't pop the keyboard up until the visitor taps the box.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) input.focus();
    else document.getElementById('ask-close').focus();
  });
  dlg.addEventListener('close', function () { root.classList.remove('ask-lock'); stopListening(); quiet(); });
  document.getElementById('ask-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    stopListening();
    say('');
    input.value = '';
    ask(text);
  });

  // 4. Ask by speaking. The button shows only where the browser supports it and the site is allowed the microphone.
  var mic = document.getElementById('ask-mic');
  var status = document.getElementById('ask-status');
  var Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  var policy = document.permissionsPolicy || document.featurePolicy;
  var rec = null;
  var LISTENING = 'Listening… tap the microphone to stop.';
  function say(text) { status.textContent = text; }
  function micOff() { rec = null; mic.classList.remove('on'); mic.setAttribute('aria-pressed', 'false'); mic.setAttribute('aria-label', 'Ask by speaking'); }
  function stopListening() { if (rec) { var r = rec; micOff(); say(''); r.abort(); } }
  if (!Speech || (policy && policy.allowsFeature && !policy.allowsFeature('microphone'))) return;
  mic.hidden = false;
  mic.addEventListener('click', function () {
    if (rec) { rec.stop(); return; } // finish: use what was heard so far
    quiet();
    // Phones only allow sound that starts from a tap, so wake the player silently now for the answer later.
    player.muted = true;
    player.src = 'voice/hello.mp3?v=4';
    player.play().then(function () { if (!playing) player.pause(); }).catch(function () {});
    var r = new Speech();
    var heard = '', problem = '';
    r.lang = 'en-GB';
    r.interimResults = true;
    r.onresult = function (e) {
      if (rec !== r) return;
      heard = Array.prototype.map.call(e.results, function (x) { return x[0].transcript; }).join(' ').trim().slice(0, 300);
      input.value = heard;
    };
    r.onerror = function (e) {
      problem = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'The microphone is blocked. Please allow it in your browser, or type your question.'
        : e.error === 'no-speech' ? "I didn't hear anything. Please tap the microphone and try again."
        : "Speaking isn't working right now. Please type your question.";
    };
    r.onend = function () {
      if (rec !== r) return; // closed or replaced by typing
      micOff();
      if (heard && !problem) { say(''); input.value = ''; ask(heard, true); }
      else say(problem || "I didn't hear anything. Please tap the microphone and try again.");
    };
    try { r.start(); } catch (err) { say("Speaking isn't working right now. Please type your question."); return; }
    rec = r;
    input.value = '';
    mic.classList.add('on');
    mic.setAttribute('aria-pressed', 'true');
    mic.setAttribute('aria-label', 'Stop listening');
    say(LISTENING);
  });
})();
