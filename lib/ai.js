import { currentModel, styleNote } from './defaults'
import { persona } from './pet'
import { isWeatherQuestion, weatherNote } from './weather'

const CLAUDE_URL = 'https://api.anthropic.com/v1/messages'
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions'
const MAX_HISTORY = 10 // 5 Fragen + 5 Antworten

function pad(n) {
  return n < 10 ? '0' + n : '' + n
}

export function systemPrompt(now, { style, weather, role } = {}) {
  const days = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']
  const date = `${days[now.getDay()]}, ${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`
  return (
    'Deine Antworten werden auf einer kleinen Smartwatch gelesen. Antworte direkt und in höchstens ' +
    'etwa 60 Wörtern, außer es wird ausdrücklich mehr verlangt. Schreib reinen Text ohne Markdown, ' +
    'Tabellen oder Emojis, weil die Uhr das nicht darstellen kann. Antworte in der Sprache der Frage. ' +
    'Die Fragen werden mühsam auf einer Mini-Tastatur getippt: Rechne mit Tippfehlern, Abkürzungen und ' +
    'fehlender Großschreibung. Du hast keinen Internetzugang; sag es, wenn eine Frage aktuelle Daten ' +
    `wie Nachrichten braucht, die hier nicht stehen. Jetzt ist ${date}, ${time} Uhr.` +
    (weather ? ` ${weather}` : '') +
    (style ? ` Der Nutzer wünscht sich diesen Stil, er geht bei Sprache und Länge vor: ${style}` : '') +
    (role ? ` ${role}` : '')
  )
}

// Verlauf beginnt immer mit einer Frage. Antworten von Gemini tragen zusätzlich ihr Modell und dessen Original-Schritte (steps)
export function trimHistory(history) {
  const h = history.slice(-MAX_HISTORY)
  while (h.length && h[0].role !== 'user') h.shift()
  return h
}

export function cleanForWatch(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function errorMessage(provider, status, body) {
  const error = (body && body.error) || {}
  const msg = error.message || ''
  if (provider === 'gemini') {
    if (/api key not valid|api key expired|api_key_invalid/i.test(msg) || status === 401) {
      return 'Der Gemini-Key ist ungültig. Prüf ihn in den App-Einstellungen in der Zepp-App.'
    }
    if (/free tier is not available|location is not supported|not available in your country/i.test(msg)) {
      return 'Google bietet Gemini in deinem Land nicht kostenlos an. Dafür müsstest du bei Google eine Zahlungsart hinterlegen.'
    }
    if (status === 403) return 'Google lehnt den Gemini-Key ab. Erstell auf aistudio.google.com/apikey einen neuen.'
    if (status === 429 || /quota|rate limit/i.test(msg)) {
      return 'Das kostenlose Limit von Gemini ist gerade erreicht. Warte eine Minute. Klappt es dann nicht, geht es morgen wieder.'
    }
    if (status >= 500) return 'Gemini ist gerade überlastet. Versuch es gleich nochmal.'
  } else {
    if (status === 401) return 'Der Claude-Key ist ungültig. Prüf ihn in den App-Einstellungen in der Zepp-App.'
    if (/credit balance/i.test(msg)) return 'Dein Claude-Guthaben ist leer. Lade es auf platform.claude.com auf.'
    if (status === 429) return 'Zu viele Anfragen. Warte kurz und versuch es nochmal.'
    if (status >= 500) return 'Claude ist gerade überlastet. Versuch es gleich nochmal.'
  }
  return `Fehler${status ? ' ' + status : ''}: ${msg || 'unbekannt'}`
}

function claudeRequest({ apiKey, model, messages, system }) {
  const headers = {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': '2026-10-21'
  }
  const body = {
    model,
    max_tokens: 4000,
    output_config: { effort: 'low' },
    system,
    messages: messages.map(({ role, content }) => ({ role, content }))
  }
  // Lehnt der Sicherheitsfilter ab, antwortet serverseitig ein Ersatzmodell (bei Haiku nicht verfügbar)
  if (model.indexOf('haiku') === -1) {
    headers['anthropic-beta'] = 'server-side-fallback-2026-07-01'
    body.fallbacks = 'default'
  }
  return { url: CLAUDE_URL, method: 'POST', headers, body: JSON.stringify(body) }
}

function geminiRequest({ apiKey, model, messages, system }) {
  const text = (type, content) => ({ type, content: [{ type: 'text', text: content }] })
  const input = []
  messages.forEach((m) => {
    if (m.role === 'user') input.push(text('user_input', m.content))
    // Google verlangt die Schritte unverändert zurück; sie gelten aber nur für das Modell, von dem sie stammen
    else if (m.steps && m.model === model) input.push(...m.steps)
    else input.push(text('model_output', m.content))
  })
  return {
    url: GEMINI_URL,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
      'Api-Revision': '2026-05-20'
    },
    body: JSON.stringify({
      model,
      store: false,
      system_instruction: system,
      generation_config: { thinking_level: 'minimal', max_output_tokens: 4000 },
      input
    })
  }
}

function joinText(blocks) {
  return (blocks || []).filter((b) => b.type === 'text').map((b) => b.text).join('')
}

// Beide Anbieter liefern danach dasselbe: { text, cut, refused, steps }
function readClaude(data) {
  return {
    text: joinText(data.content),
    cut: data.stop_reason === 'max_tokens',
    refused: data.stop_reason === 'refusal'
  }
}

function readGemini(data) {
  const steps = data.steps || []
  return {
    text: steps.filter((s) => s.type === 'model_output').map((s) => joinText(s.content)).join(''),
    cut: data.status === 'incomplete',
    steps
  }
}

const PROVIDERS = {
  gemini: { name: 'Gemini', keyName: 'geminiKey', build: geminiRequest, read: readGemini },
  claude: { name: 'Claude', keyName: 'apiKey', build: claudeRequest, read: readClaude }
}

// Gibt { answer } oder { error } zurück und wirft nie
export async function askAI({ storage, fetchFn, question, followup, pet, now = new Date() }) {
  const { provider, value: model } = currentModel(storage)
  const { name, keyName, build, read } = PROVIDERS[provider]
  const apiKey = (storage.getItem(keyName) || '').trim()
  if (!apiKey) {
    return { error: `Es fehlt noch der ${name}-Key. Trag ihn in der Zepp-App in den Einstellungen von "Frag KI" ein.` }
  }

  // Gespräche mit dem Haustier haben einen eigenen Verlauf
  const historyKey = pet ? 'petHistory' : 'history'
  let history = []
  if (followup) {
    try {
      history = JSON.parse(storage.getItem(historyKey)) || []
    } catch (e) {}
  }
  const messages = trimHistory(history.concat({ role: 'user', content: question }))

  // Auch bei „und morgen?“ nach einer Wetterfrage braucht die KI die Daten
  const weather = messages.some((m) => m.role === 'user' && isWeatherQuestion(m.content))
    ? await weatherNote({ storage, fetchFn })
    : ''
  const system = systemPrompt(now, { style: styleNote(storage), weather, role: pet ? persona(pet) : '' })

  let res, data
  try {
    res = await fetchFn(build({ apiKey, model, messages, system }))
  } catch (e) {
    return { error: 'Keine Verbindung. Hat dein Handy Internet?' }
  }
  try {
    data = typeof res.body === 'string' ? JSON.parse(res.body) : res.body
  } catch (e) {}
  // Manche Zepp-Versionen liefern keinen Status, deshalb zählt auch der Fehler im Body
  if ((res.status && res.status !== 200) || !data || data.error) {
    return { error: errorMessage(provider, res.status || 0, data) }
  }

  const { text, cut, refused, steps } = read(data)
  if (refused) return { error: `Diese Frage kann ${name} nicht beantworten.` }
  let answer = cleanForWatch(text)
  if (!answer) return { error: 'Es kam keine Antwort. Versuch es nochmal.' }
  if (cut) answer += ' …'

  const reply = { role: 'assistant', content: answer }
  if (steps) Object.assign(reply, { steps, model })
  storage.setItem(historyKey, JSON.stringify(messages.concat(reply)))
  return { answer }
}
