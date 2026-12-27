import './loader.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const { askAI, trimHistory, cleanForWatch } = await import('../lib/ai.js')
const { createInput, KEYS, MAX_LENGTH } = await import('../lib/multitap.js')
const { SLOTS, BOTTOM, visibleChars } = await import('../lib/qwertz.js')
const { readQuestions, currentModel, DEFAULT_QUESTIONS, MODELS } = await import('../lib/defaults.js')

const store = (init = {}) => {
  const m = { ...init }
  return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => (m[k] = v) }
}
const OPUS = 'claude-opus-5-6'
const reply = (text, extra = {}) => ({
  status: 200,
  body: { type: 'message', stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text }], ...extra }
})

test('ohne Key wird nichts gesendet', async () => {
  const r = await askAI({ storage: store(), fetchFn: () => assert.fail(), question: 'hi' })
  assert.match(r.error, /Gemini-Key/)
  const c = await askAI({ storage: store({ geminiKey: 'g', model: OPUS }), fetchFn: () => assert.fail(), question: 'hi' })
  assert.match(c.error, /Claude-Key/)
})

test('Claude: Anfrage, Antwort und Weiterfragen', async () => {
  const storage = store({ apiKey: ' k ', model: OPUS })
  const sent = []
  const fetchFn = async (o) => (sent.push(o), reply('**Ja** 😀'))
  assert.deepEqual(await askAI({ storage, fetchFn, question: 'eins' }), { answer: 'Ja' })
  await askAI({ storage, fetchFn, question: 'zwei', followup: true })
  await askAI({ storage, fetchFn, question: 'neu', followup: false })
  const bodies = sent.map((s) => JSON.parse(s.body))
  assert.equal(sent[0].headers['x-api-key'], 'k')
  assert.deepEqual(bodies[1].messages, [
    { role: 'user', content: 'eins' }, { role: 'assistant', content: 'Ja' }, { role: 'user', content: 'zwei' }
  ])
  assert.equal(bodies[2].messages.length, 1)
  assert.equal(bodies[0].fallbacks, 'default')
})

test('Haiku ohne fallbacks, String-Body wird gelesen', async () => {
  let body
  const r = await askAI({
    storage: store({ apiKey: 'k', model: 'claude-haiku-5-5' }), question: 'x',
    fetchFn: async (o) => ((body = JSON.parse(o.body)), { body: JSON.stringify(reply('ok').body) })
  })
  assert.equal(r.answer, 'ok')
  assert.equal('fallbacks' in body, false)
})

test('Claude: Fehler werden verständlich und löschen den Verlauf nicht', async () => {
  const storage = store({ apiKey: 'k', model: OPUS, history: '[1]' })
  const run = (res) => askAI({ storage, question: 'x', fetchFn: async () => { if (!res) throw 1; return res } })
  const err = (message) => ({ type: 'error', error: { message } })
  assert.match((await run({ status: 401, body: err('x') })).error, /ungültig/)
  assert.match((await run({ status: 400, body: err('Your credit balance is too low') })).error, /Guthaben/)
  assert.match((await run({ status: 529, body: '<html>' })).error, /überlastet/)
  assert.match((await run(null)).error, /Internet/)
  assert.match((await run(reply('', { stop_reason: 'refusal', content: [] }))).error, /nicht beantworten/)
  assert.equal(storage.m.history, '[1]')
})

const gemini = (text, extra = {}) => ({
  status: 200,
  body: { status: 'completed', steps: [{ type: 'thought', signature: 'sig-' + text }, { type: 'model_output', content: [{ type: 'text', text }] }], ...extra }
})
const userStep = (text) => ({ type: 'user_input', content: [{ type: 'text', text }] })

test('Gemini ist Voreinstellung und bekommt seine Schritte unverändert zurück', async () => {
  const storage = store({ geminiKey: ' g ', apiKey: 'claude-geheim' })
  const sent = []
  const first = gemini('**Ja** 😀')
  const fetchFn = async (o) => (sent.push(o), sent.length === 1 ? first : gemini('ok'))
  assert.deepEqual(await askAI({ storage, fetchFn, question: 'eins' }), { answer: 'Ja' })
  await askAI({ storage, fetchFn, question: 'zwei', followup: true })
  await askAI({ storage, fetchFn, question: 'neu', followup: false })
  assert.equal(sent[0].url, 'https://generativelanguage.googleapis.com/v1beta/interactions')
  assert.equal(sent[0].headers['x-goog-api-key'], 'g')
  assert.equal(sent[0].headers['Api-Revision'], '2026-05-20')
  assert.equal(JSON.stringify(sent).includes('claude-geheim'), false)
  const bodies = sent.map((s) => JSON.parse(s.body))
  assert.equal(bodies[0].model, 'gemini-3.5-flash-lite')
  assert.equal(bodies[0].generation_config.thinking_level, 'minimal')
  assert.equal(bodies[0].store, false)
  assert.deepEqual(bodies[1].input, [userStep('eins'), ...first.body.steps, userStep('zwei')])
  assert.deepEqual(bodies[2].input, [userStep('neu')])
})

test('Modellwechsel mitten im Gespräch', async () => {
  const storage = store({ geminiKey: 'g', apiKey: 'k' })
  let body
  const ask = (question, answer) =>
    askAI({ storage, question, followup: true, fetchFn: async (o) => ((body = JSON.parse(o.body)), answer) })
  await ask('a', gemini('A'))
  storage.setItem('model', OPUS)
  await ask('b', reply('B'))
  assert.deepEqual(body.messages, [
    { role: 'user', content: 'a' }, { role: 'assistant', content: 'A' }, { role: 'user', content: 'b' }
  ])
  storage.setItem('model', 'gemini-3.5-flash-lite')
  await ask('c', gemini('C'))
  assert.deepEqual(body.input, [
    userStep('a'), ...gemini('A').body.steps, userStep('b'),
    { type: 'model_output', content: [{ type: 'text', text: 'B' }] }, userStep('c')
  ])
  // Anderes Gemini-Modell: nur der Text, keine fremden Signaturen
  storage.setItem('model', 'gemini-helium')
  await ask('d', gemini('D'))
  assert.equal(JSON.stringify(body.input).includes('sig-'), false)
  assert.equal(body.input.length, 7)
})

test('Gemini: Fehler werden verständlich und löschen den Verlauf nicht', async () => {
  const storage = store({ geminiKey: 'g', history: '[1]' })
  const run = async (res) => (await askAI({ storage, question: 'x', fetchFn: async () => res })).error
  const err = (message) => ({ error: { message } })
  const badKey = err('API key not valid. Please pass a valid API key.')
  assert.match(await run({ status: 400, body: badKey }), /Gemini-Key ist ungültig/)
  assert.match(await run({ body: JSON.stringify(badKey) }), /Gemini-Key ist ungültig/)
  assert.match(await run({ status: 400, body: err('Gemini API free tier is not available in your country. Please enable billing.') }), /deinem Land/)
  assert.match(await run({ status: 403, body: err('x') }), /lehnt/)
  assert.match(await run({ status: 429, body: err('x') }), /Limit/)
  assert.match(await run({ status: 503, body: '<html>' }), /überlastet/)
  assert.match(await run({ body: '<html>' }), /unbekannt/)
  assert.match(await run(gemini('', { steps: [] })), /keine Antwort/)
  assert.equal(storage.m.history, '[1]')
})

test('Gemini: abgeschnittene Antwort und String-Body', async () => {
  const body = JSON.stringify(gemini('Teil', { status: 'incomplete' }).body)
  const r = await askAI({ storage: store({ geminiKey: 'g' }), question: 'x', fetchFn: async () => ({ body }) })
  assert.equal(r.answer, 'Teil …')
})

test('Modellwahl: Standard, gewählt, unbekannt', () => {
  assert.equal(currentModel(store()).provider, 'gemini')
  assert.equal(currentModel(store({ model: OPUS })).provider, 'claude')
  assert.equal(currentModel(store({ model: 'weg' })), MODELS[0])
})

test('Verlauf beginnt immer mit einer Frage', () => {
  const h = Array.from({ length: 21 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: '' + i }))
  const t = trimHistory(h)
  assert.equal(t[0].role, 'user')
  assert.equal(t.at(-1).content, '20')
  assert.ok(t.length <= 10)
})

test('Text säubern behält Umlaute und Zeichen', () => {
  assert.equal(cleanForWatch('## Größe\n\n\n\n5 × 3 = 15 €'), 'Größe\n\n5 × 3 = 15 €')
})

test('Mehrfachtippen', () => {
  const i = createInput(), [, abc, def] = KEYS
  i.tap(abc, 0); i.tap(abc, 300); i.tap(def, 500); i.tap(def, 2000)
  assert.equal(i.text, 'bdd')
  i.insert(' '); i.tap(def, 2100); i.backspace(); i.tap(def, 2200)
  assert.equal(i.text, 'bdd d')
  for (let n = 0; n < 300; n++) i.insert('x')
  assert.equal(i.text.length, MAX_LENGTH)
})

test('QWERTZ: beide Seiten zusammen haben alle Zeichen, nichts ragt hinaus', () => {
  const chars = (s) => [...visibleChars(s, false), ...visibleChars(s, true)]
  for (const c of 'abcdefghijklmnopqrstuvwxyzäöüß') assert.ok(chars(false).includes(c), c)
  for (const c of '0123456789.,!?') assert.ok(chars(true).includes(c), c)
  assert.equal(visibleChars(false, false).slice(0, 6).join(''), 'qwertz')
  assert.equal(visibleChars(false, true).slice(0, 6).join(''), 'tzuiop')
  assert.equal(visibleChars(true, true).length, SLOTS.length)
  const keys = [...SLOTS, ...Object.values(BOTTOM)]
  for (let row = 0; row < 4; row++) {
    let end = 0
    for (const k of keys.filter((k) => k.row === row)) {
      assert.ok(k.x >= end)
      end = k.x + k.w
    }
    assert.ok(end <= 320)
  }
})

test('Schnellfragen: Standard, eigene, leer, kaputt', () => {
  assert.deepEqual(readQuestions(store()), DEFAULT_QUESTIONS)
  assert.deepEqual(readQuestions(store({ questions: '["a"]' })), ['a'])
  assert.deepEqual(readQuestions(store({ questions: '[]' })), [])
  assert.deepEqual(readQuestions(store({ questions: '{' })), DEFAULT_QUESTIONS)
})
