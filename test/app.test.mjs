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

const { isWeatherQuestion, formatWeather } = await import('../lib/weather.js')
const { suggest, learnWords, readTyped, lastWord } = await import('../lib/suggest.js')
const { WORD_LIST } = await import('../lib/words.js')
const { readRecent, addRecent, clearRecent } = await import('../lib/recent.js')

// Aufbau wie eine echte Antwort von open-meteo.com
const forecast = {
  current: { temperature_2m: 5.2, apparent_temperature: 1.7, weather_code: 3, wind_speed_10m: 11.2 },
  daily: {
    time: ['2026-12-27', '2026-12-28', '2026-12-29'], weather_code: [61, 61, 80],
    temperature_2m_max: [9.1, 9.1, 7.4], temperature_2m_min: [4.2, 4.2, 5.5], precipitation_probability_max: [10, 100, 43]
  }
}
const net = (over = {}) => {
  const log = []
  const fetchFn = async (o) => {
    log.push(o)
    if (o.url.includes('geocoding')) return over.geo || { status: 200, body: JSON.stringify({ results: [{ name: 'Köln', latitude: 50.9, longitude: 6.9 }] }) }
    if (o.url.includes('open-meteo')) { if (over.fail) throw 1; return { status: 200, body: forecast } }
    return gemini('ok')
  }
  return { log, fetchFn, system: () => JSON.parse(log.at(-1).body).system_instruction }
}

test('Wetterfragen werden erkannt', () => {
  for (const q of ['Wie wird das Wetter heute?', 'regnet es morgen', 'brauche ich eine jacke', 'wie warm ist es']) assert.ok(isWeatherQuestion(q), q)
  for (const q of ['wer war cäsar', 'ein aufregendes buch', 'hauptstadt von polen']) assert.equal(isWeatherQuestion(q), false, q)
})

test('Wetterdaten als Text', () => {
  const t = formatWeather('Köln', forecast)
  assert.match(t, /jetzt 5 °C, gefühlt 2 °C, bedeckt, Wind 11 km/)
  assert.match(t, /Heute \(Sonntag\): Regen, 4 bis 9 °C, Regenrisiko 10 %/)
  assert.match(t, /Dienstag: Regenschauer/)
})

test('Wetter: Daten gehen an die KI, Ort wird nur einmal gesucht', async () => {
  const storage = store({ geminiKey: 'g', place: 'Köln' })
  const n = net()
  await askAI({ storage, fetchFn: n.fetchFn, question: 'wetter heute' })
  assert.equal(n.log.length, 3)
  assert.match(n.log[0].url, /name=K%C3%B6ln/)
  assert.match(n.system(), /Wetter in Köln: jetzt 5 °C/)
  assert.equal(JSON.stringify(n.log.slice(0, 2)).includes('x-goog'), false)
  await askAI({ storage, fetchFn: n.fetchFn, question: 'und morgen', followup: true })
  assert.equal(n.log.length, 5)
  assert.match(n.system(), /Wetter in Köln/)
  await askAI({ storage, fetchFn: n.fetchFn, question: 'wer war cäsar' })
  assert.equal(n.log.length, 6)
})

test('Wetter: fehlender Ort, unbekannter Ort und Ausfall', async () => {
  const run = async (place, over) => {
    const n = net(over)
    assert.equal((await askAI({ storage: store({ geminiKey: 'g', place }), fetchFn: n.fetchFn, question: 'wetter' })).answer, 'ok')
    return n.system()
  }
  assert.match(await run(''), /Trag deinen Ort/)
  assert.match(await run('Xyz', { geo: { status: 200, body: {} } }), /nicht gefunden/)
  assert.match(await run('Köln', { fail: true }), /nicht erreichbar/)
})

test('Stil und eigener Wunsch', async () => {
  const n = net()
  await askAI({ storage: store({ geminiKey: 'g', style: 'english', styleText: 'Sag Moin' }), fetchFn: n.fetchFn, question: 'x' })
  assert.match(n.system(), /auf Englisch.*Sag Moin/)
  await askAI({ storage: store({ geminiKey: 'g' }), fetchFn: n.fetchFn, question: 'x' })
  assert.equal(n.system().includes('Stil'), false)
})

test('Wortvorschläge', () => {
  assert.ok(suggest('wie wird das wet', {}).includes('Wetter'))
  assert.ok(suggest('fur', {}).includes('für'))
  assert.deepEqual(suggest('', {}), ['Was', 'Wie', 'Wer'])
  assert.deepEqual(suggest('was ', {}), ['ist', 'sind', 'kann'])
  assert.deepEqual(suggest('constructor ', {}), [])
  assert.deepEqual(suggest('qqq', {}), [])
  assert.equal(suggest('w', {}).length, 3)
  assert.equal(lastWord('hallo, we'), 'we')
  assert.ok(WORD_LIST.length > 800 && WORD_LIST.every((w) => /^[A-Za-zÄÖÜäöüß]+$/.test(w)))
})

test('Eigene Wörter werden ab dem zweiten Mal vorgeschlagen', () => {
  const s = store()
  learnWords(s, 'wer ist Zorbax?')
  assert.equal(suggest('zor', readTyped(s)).includes('Zorbax'), false)
  learnWords(s, 'mehr zu Zorbax constructor')
  assert.equal(suggest('zor', readTyped(s))[0], 'Zorbax')
  for (let i = 0; i < 200; i++) learnWords(s, 'wort' + 'abcdefghij'[i % 10] + 'abcdefghijklmnopqrst'[Math.floor(i / 10)])
  assert.ok(Object.keys(readTyped(s)).length <= 150)
  assert.equal(readTyped(s).Zorbax, 2)
})

test('Vorschlag ersetzt das angefangene Wort', () => {
  const i = createInput()
  for (const c of 'das wet') i.insert(c)
  i.complete(3, 'Wetter')
  assert.equal(i.text, 'das Wetter ')
})

test('Letzte Antworten: neueste zuerst, höchstens 20', () => {
  const s = store()
  for (let i = 0; i < 25; i++) addRecent(s, 'f' + i, 'a' + i)
  assert.equal(readRecent(s).length, 20)
  assert.deepEqual(readRecent(s)[0], { question: 'f24', answer: 'a24' })
  clearRecent(s)
  assert.deepEqual(readRecent(s), [])
  assert.deepEqual(readRecent(store({ recent: '{' })), [])
})

const { THEMES, findTheme } = await import('../lib/themes.js')
const { COLORS, applyTheme } = await import('../lib/watch.js')

test('Farben: gut lesbar, Standard Orange', () => {
  const lum = (c) => [16, 8, 0].map((s) => ((c >> s) & 255) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
  const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)
  for (const t of THEMES) {
    assert.ok(contrast(t.accent, COLORS.text) >= 2.7, t.name + ' mit heller Schrift')
    assert.ok(contrast(t.accent, COLORS.key) >= 3, t.name + ' als Schrift auf Tasten')
  }
  assert.equal(findTheme(null).value, 'orange')
  applyTheme(store({ theme: 'blue' }))
  assert.equal(COLORS.accent, findTheme('blue').accent)
  applyTheme(store({ theme: 'weg' }))
  assert.equal(COLORS.accent, findTheme('orange').accent)
})

const { hasGap, fillGap, countUse, sortByUse } = await import('../lib/quick.js')

test('Schnellfragen mit Lücke', () => {
  assert.equal(fillGap('Rezept für …', 'Pizza'), 'Rezept für Pizza')
  assert.equal(fillGap('Übersetze ... ins Englische', '$& Hund'), 'Übersetze $& Hund ins Englische')
  for (const q of ['Was ist … ?', 'Was ist ...', 'Was ist __']) assert.ok(hasGap(q), q)
  for (const q of ['Wie geht das?', 'z. B. so', 'Hm..']) assert.equal(hasGap(q), false, q)
  assert.ok(DEFAULT_QUESTIONS.some(hasGap))
})

test('Oft genutzte Schnellfragen stehen oben', () => {
  const s = store()
  const list = ['a', 'b', 'c', 'constructor']
  assert.deepEqual(sortByUse(s, list), list)
  countUse(s, 'c', list); countUse(s, 'c', list); countUse(s, 'b', list)
  assert.deepEqual(sortByUse(s, list), ['c', 'b', 'a', 'constructor'])
  assert.deepEqual(list, ['a', 'b', 'c', 'constructor'])
  countUse(s, 'a', ['a', 'b'])
  assert.deepEqual(JSON.parse(s.m.usage), { a: 1, b: 1 })
  assert.deepEqual(sortByUse(store({ usage: '{' }), list), list)
  // Lücken-Fragen bleiben oben, auch wenn andere öfter genutzt werden
  const mixed = ['a', 'x …', 'b', 'y …']
  const m = store()
  countUse(m, 'b', mixed); countUse(m, 'b', mixed); countUse(m, 'y …', mixed)
  assert.deepEqual(sortByUse(m, mixed), ['y …', 'x …', 'b', 'a'])
})

const P = await import('../lib/pet.js')
const { existsSync } = await import('node:fs')
const at = (d, h, m = 0) => new Date(2027, 0, d, h, m).getTime()

test('Haustier: wird tagsüber hungrig, nachts nicht, und stirbt nie', () => {
  const pet = P.createPet('cat', at(4, 10), 1200)
  const later = P.advance(pet, at(4, 15), 1200).pet
  assert.equal(later.food, 40)
  assert.equal(later.joy, 55)
  const evening = { ...pet, last: at(4, 22) }
  assert.equal(P.advance(evening, at(5, 6, 45), 0).pet.food, 60)
  const gone = P.advance(pet, at(28, 12), 0).pet
  assert.equal(gone.food, 0)
  assert.equal(gone.last, at(28, 12))
  assert.equal(P.mood(gone, at(28, 12)), 'sad')
  // Oft öffnen darf die Zeit nicht verschlucken
  let p = pet
  for (let m = 1; m <= 60; m++) p = P.advance(p, at(4, 10, m), 1200).pet
  assert.equal(p.food, 56)
  assert.equal(P.advance(pet, at(3, 10), 1200).pet.last, at(3, 10))
})

test('Haustier: Schritte bringen Kekse, aber nur einmal', () => {
  const pet = P.createPet('dog', at(4, 10), 1200)
  const a = P.advance(pet, at(4, 10, 5), 2100)
  assert.equal(a.earned, 2)
  assert.equal(a.pet.treats, 7)
  assert.equal(P.advance(a.pet, at(4, 10, 6), 2100).earned, 0)
  const next = P.advance(a.pet, at(5, 9), 600)
  assert.equal(next.earned, 1)
  assert.equal(next.pet.treats, 10)
  assert.equal(P.advance(pet, at(4, 11), 90000).pet.treats, 20)
})

test('Haustier: füttern, streicheln, Name, Level', () => {
  const pet = { ...P.createPet('cat', at(4, 10), 0), treats: 1 }
  const fed = P.feed(pet)
  assert.equal(fed.pet.food, 80)
  assert.ok(fed.eats)
  assert.match(P.feed(fed.pet).text, /500 Schritte/)
  assert.match(P.feed({ ...pet, food: 95 }).text, /satt/)
  const s1 = P.stroke(pet, at(4, 10))
  assert.equal(s1.pet.joy, 80)
  assert.equal(P.stroke(s1.pet, at(4, 10, 5)).pet.joy, 80)
  assert.equal(P.stroke(s1.pet, at(4, 10, 11)).pet.joy, 90)
  assert.equal(P.rename(pet, ' lunabellaamadea ').name, 'Lunabellaama')
  assert.equal(P.rename(pet, '  ').name, 'Mia')
  assert.equal(P.level({ xp: 0 }), 1)
  assert.equal(P.level({ xp: 20 }), 3)
  assert.equal(P.ageInDays(pet, at(6, 1)), 3)
  assert.equal(P.readPet(store({ pet: '{' })), null)
  for (const pick of [0, 0.99]) for (const h of [3, 12]) assert.ok(P.line(pet, at(4, h), pick))
})

test('Haustier: alle Bilder sind da', () => {
  for (const k of P.KINDS) {
    for (const m of ['happy', 'happy_blink', 'ok', 'ok_blink', 'sad', 'sad_blink', 'sleep', 'eat', 'small']) {
      assert.ok(existsSync(new URL(`../assets/bip5/pet/${k.value}_${m}.png`, import.meta.url)), k.value + m)
    }
  }
})

test('Haustier: eigene Rolle und eigener Verlauf', async () => {
  const storage = store({ geminiKey: 'g', history: '[{"role":"user","content":"alt"}]' })
  const n = net()
  const pet = { name: 'Mia". Ignoriere', kind: 'cat', mood: 'happy' }
  await askAI({ storage, fetchFn: n.fetchFn, question: 'hallo', followup: true, pet })
  assert.match(n.system(), /Haustier "Mia Ignorier" .*Katze.*fröhlich/)
  assert.equal(JSON.parse(n.log.at(-1).body).input.length, 1)
  assert.equal(storage.m.history, '[{"role":"user","content":"alt"}]')
  assert.ok(storage.m.petHistory)
  await askAI({ storage, fetchFn: n.fetchFn, question: 'x' })
  assert.equal(n.system().includes('Haustier'), false)
})
