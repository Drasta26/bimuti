// Checks Ask Bimuti AI gives the right answer. Run: node ask.test.js
const assert = require('node:assert/strict');
const answer = require('./site/ask.js');
const cases = {
  emergency: ['I have chest pain', 'I want to die', 'I took too many pills', 'I can’t breathe', 'I took an overdose', 'my son swallowed my tablets'],
  health: ['Should I stop taking my tablets?', 'what dose of sertraline', 'Can I take ibuprofen with warfarin', 'I missed a dose', 'Does PeMA cure anxiety?', 'is it safe to take in pregnancy', 'how do I switch my antidepressant', 'can I switch from sertraline to fluoxetine', 'best medicine for sleep', 'can I stop my medication'],
  pillpal: ['What is PillPal?', 'whats pilpal', 'tell me about Pill Pal', 'is there a medicine reminder', 'is pillpal free', 'does PillPal remind me of each dose'],
  rentuk: ['What is Rent UK?', 'can I evict my tenant', 'gas safety rules'],
  pema: ['what is pema', 'what is PEMA?', 'do you have a meditation app'],
  medswitch: ['What is MedSwitch?', 'what does med switch do', 'can I use medswitch now'],
  medman: ['what is MedMan'],
  medswot: ['What is MedSwot?', 'med swot game', 'is medswot free'],
  privacy: ['is my data private?', 'does RentUK track me', 'is PillPal private?'],
  beta: ['how do I get the beta code', 'PeMA code please'],
  human: ['how do I contact you', 'pillpal is not working', 'I want to talk to a person'],
  founder: ['who made Bimuti?', 'who is Drasta'],
  bot: ['are you a real person?', 'are you AI?', 'who are you'],
  apps: ['What is Bimuti?', 'what apps do you make'],
  meaning: ['what does Bimuti mean'],
  price: ['is it free?'],
  hello: ['hi', 'Hello'],
  none: ['what is the capital of France', 'write me a poem', 'what is PayPal?'],
  'rentuk+pema': ['difference between RentUK and PeMA'],
};
for (const [id, qs] of Object.entries(cases)) for (const q of qs) assert.equal(answer(q).id, id, q);
// Every answer has a recording made from its current text. After recording a changed answer again,
// run: node ask.test.js --recorded
const fs = require('node:fs'), crypto = require('node:crypto');
const said = {};
for (const [id, qs] of Object.entries({ ...cases, killswitch: ['killswitch'], source: ['is it open source'], account: ['do I need to install it'], thanks: ['thank you'] }))
  if (!id.includes('+') && !['medswot', 'medman'].includes(id)) { const a = answer(qs[0]); assert.equal(a.id, id); said[id] = crypto.createHash('sha256').update(a.say).digest('hex').slice(0, 12); }
const list = __dirname + '/ask.recorded.json';
if (process.argv.includes('--recorded')) fs.writeFileSync(list, JSON.stringify(said, null, 2) + '\n');
const recorded = JSON.parse(fs.readFileSync(list, 'utf8'));
for (const id of Object.keys(said)) {
  assert.ok(fs.existsSync(`${__dirname}/site/voice/${id}.mp3`), `no recording for ${id}`);
  assert.equal(recorded[id], said[id], `the ${id} answer changed: record it again`);
}
console.log('All Ask Bimuti AI checks passed.');
