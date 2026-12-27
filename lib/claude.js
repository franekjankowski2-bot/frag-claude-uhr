import { DEFAULT_MODEL } from './defaults'

const API_URL = 'https://api.anthropic.com/v1/messages'
const MAX_HISTORY = 10 // 5 Fragen + 5 Antworten

function pad(n) {
  return n < 10 ? '0' + n : '' + n
}

export function systemPrompt(now) {
  const days = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']
  const date = `${days[now.getDay()]}, ${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`
  return (
    'Deine Antworten werden auf einer kleinen Smartwatch gelesen. Antworte direkt und in höchstens ' +
    'etwa 60 Wörtern, außer es wird ausdrücklich mehr verlangt. Schreib reinen Text ohne Markdown, ' +
    'Tabellen oder Emojis, weil die Uhr das nicht darstellen kann. Antworte in der Sprache der Frage. ' +
    'Die Fragen werden mühsam auf einer Mini-Tastatur getippt: Rechne mit Tippfehlern, Abkürzungen und ' +
    'fehlender Großschreibung. Du hast keinen Internetzugang; sag es, wenn eine Frage aktuelle Daten ' +
    `wie Wetter oder Nachrichten braucht. Jetzt ist ${date}, ${time} Uhr.`
  )
}

// Verlauf ist reiner Text und beginnt immer mit einer Frage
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

export function errorMessage(status, body) {
  const msg = (body && body.error && body.error.message) || ''
  if (status === 401) return 'Der API-Key ist ungültig. Prüf ihn in den App-Einstellungen in der Zepp-App.'
  if (/credit balance/i.test(msg)) return 'Dein API-Guthaben ist leer. Lade es auf platform.claude.com auf.'
  if (status === 429) return 'Zu viele Anfragen. Warte kurz und versuch es nochmal.'
  if (status >= 500) return 'Claude ist gerade überlastet. Versuch es gleich nochmal.'
  return `Fehler ${status}: ${msg || 'unbekannt'}`
}

export function buildRequest({ apiKey, model, messages, now }) {
  const headers = {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': '2026-10-21'
  }
  const body = {
    model,
    max_tokens: 4000,
    output_config: { effort: 'low' },
    system: systemPrompt(now),
    messages
  }
  // Lehnt der Sicherheitsfilter ab, antwortet serverseitig ein Ersatzmodell (bei Haiku nicht verfügbar)
  if (model.indexOf('haiku') === -1) {
    headers['anthropic-beta'] = 'server-side-fallback-2026-07-01'
    body.fallbacks = 'default'
  }
  return { url: API_URL, method: 'POST', headers, body: JSON.stringify(body) }
}

// Gibt { answer } oder { error } zurück und wirft nie
export async function askClaude({ storage, fetchFn, question, followup, now = new Date() }) {
  const apiKey = (storage.getItem('apiKey') || '').trim()
  if (!apiKey) return { error: 'Es fehlt noch der API-Key. Trag ihn in der Zepp-App in den Einstellungen von "Frag Claude" ein.' }

  let history = []
  if (followup) {
    try {
      history = JSON.parse(storage.getItem('history')) || []
    } catch (e) {}
  }
  const messages = trimHistory(history.concat({ role: 'user', content: question }))

  let res, data
  try {
    res = await fetchFn(buildRequest({ apiKey, model: storage.getItem('model') || DEFAULT_MODEL, messages, now }))
  } catch (e) {
    return { error: 'Keine Verbindung. Hat dein Handy Internet?' }
  }
  try {
    data = typeof res.body === 'string' ? JSON.parse(res.body) : res.body
  } catch (e) {}
  // Manche Zepp-Versionen liefern keinen Status, deshalb zählt auch der Fehler im Body
  if ((res.status && res.status !== 200) || !data || data.type === 'error') {
    return { error: errorMessage(res.status || 0, data) }
  }
  if (data.stop_reason === 'refusal') return { error: 'Diese Frage kann Claude nicht beantworten.' }

  let answer = cleanForWatch(
    (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('')
  )
  if (!answer) return { error: 'Es kam keine Antwort. Versuch es nochmal.' }
  if (data.stop_reason === 'max_tokens') answer += ' …'

  storage.setItem('history', JSON.stringify(messages.concat({ role: 'assistant', content: answer })))
  return { answer }
}
