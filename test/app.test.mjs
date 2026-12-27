import './loader.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const { askClaude, trimHistory, cleanForWatch } = await import('../lib/claude.js')
const { createInput, KEYS, MAX_LENGTH } = await import('../lib/multitap.js')
const { readQuestions, DEFAULT_QUESTIONS } = await import('../lib/defaults.js')

const store = (init = {}) => {
  const m = { ...init }
  return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => (m[k] = v) }
}
const reply = (text, extra = {}) => ({
  status: 200,
  body: { type: 'message', stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text }], ...extra }
})

test('ohne Key wird nichts gesendet', async () => {
  const r = await askClaude({ storage: store(), fetchFn: () => assert.fail(), question: 'hi' })
  assert.match(r.error, /API-Key/)
})

test('Anfrage, Antwort und Weiterfragen', async () => {
  const storage = store({ apiKey: ' k ' })
  const sent = []
  const fetchFn = async (o) => (sent.push(o), reply('**Ja** 😀'))
  assert.deepEqual(await askClaude({ storage, fetchFn, question: 'eins' }), { answer: 'Ja' })
  await askClaude({ storage, fetchFn, question: 'zwei', followup: true })
  await askClaude({ storage, fetchFn, question: 'neu', followup: false })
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
  const r = await askClaude({
    storage: store({ apiKey: 'k', model: 'claude-haiku-5-5' }), question: 'x',
    fetchFn: async (o) => ((body = JSON.parse(o.body)), { body: JSON.stringify(reply('ok').body) })
  })
  assert.equal(r.answer, 'ok')
  assert.equal('fallbacks' in body, false)
})

test('Fehler werden verständlich und löschen den Verlauf nicht', async () => {
  const storage = store({ apiKey: 'k', history: '[1]' })
  const run = (res) => askClaude({ storage, question: 'x', fetchFn: async () => { if (!res) throw 1; return res } })
  const err = (message) => ({ type: 'error', error: { message } })
  assert.match((await run({ status: 401, body: err('x') })).error, /ungültig/)
  assert.match((await run({ status: 400, body: err('Your credit balance is too low') })).error, /Guthaben/)
  assert.match((await run({ status: 529, body: '<html>' })).error, /überlastet/)
  assert.match((await run(null)).error, /Internet/)
  assert.match((await run(reply('', { stop_reason: 'refusal', content: [] }))).error, /nicht beantworten/)
  assert.equal(storage.m.history, '[1]')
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

test('Schnellfragen: Standard, eigene, leer, kaputt', () => {
  assert.deepEqual(readQuestions(store()), DEFAULT_QUESTIONS)
  assert.deepEqual(readQuestions(store({ questions: '["a"]' })), ['a'])
  assert.deepEqual(readQuestions(store({ questions: '[]' })), [])
  assert.deepEqual(readQuestions(store({ questions: '{' })), DEFAULT_QUESTIONS)
})
