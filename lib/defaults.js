// „…“ ist eine Lücke: Antippen öffnet die Tastatur, getippt wird nur das fehlende Wort
export const GAP_QUESTIONS = ['Auf Englisch: …', 'Erkläre mir …', 'Rezept für …']

export const DEFAULT_QUESTIONS = [
  'Wie wird das Wetter heute?',
  'Gib mir einen Motivationsspruch',
  'Erzähl mir einen kurzen Witz',
  'Nenn mir einen spannenden Fakt',
  'Was kann ich schnell und gesund kochen?',
  'Gib mir eine 5-Minuten-Übung'
].concat(GAP_QUESTIONS)

export const MODELS = [
  { name: 'Gemini schnell (kostenlose Stufe)', value: 'gemini-3.5-flash-lite', provider: 'gemini' },
  { name: 'Gemini schlau (kostenlos, langsamer)', value: 'gemini-helium', provider: 'gemini' },
  { name: 'Claude Opus 5.6 (kostet, am schlausten)', value: 'claude-opus-5-6', provider: 'claude' },
  { name: 'Claude Sonnet 5.6 (kostet, halber Preis)', value: 'claude-sonnet-5-6', provider: 'claude' },
  { name: 'Claude Haiku 5.5 (kostet, am günstigsten)', value: 'claude-haiku-5-5', provider: 'claude' }
]

// Antwortstile für die Einstellungen; prompt geht an die KI
export const STYLES = [
  { name: 'Normal', value: 'normal', prompt: '' },
  { name: 'Ganz kurz', value: 'short', prompt: 'Antworte in höchstens 20 Wörtern.' },
  { name: 'Lustig', value: 'funny', prompt: 'Antworte humorvoll, aber inhaltlich richtig.' },
  { name: 'Ganz einfach erklärt', value: 'simple', prompt: 'Benutze sehr einfache, kurze Sätze und keine Fachwörter.' },
  { name: 'Englisch üben', value: 'english', prompt: 'Antworte immer auf Englisch, mit einfachen Wörtern zum Üben.' }
]

export function currentStyle(storage) {
  const saved = storage.getItem('style')
  return STYLES.find((s) => s.value === saved) || STYLES[0]
}

// Gewählter Stil und eigener Wunsch zusammen, leer wenn nichts eingestellt ist
export function styleNote(storage) {
  const own = (storage.getItem('styleText') || '').trim()
  return [currentStyle(storage).prompt, own].filter(Boolean).join(' ')
}

// Gewähltes Modell; nichts oder Unbekanntes gespeichert -> Gemini
export function currentModel(storage) {
  const saved = storage.getItem('model')
  return MODELS.find((m) => m.value === saved) || MODELS[0]
}

// Liest die Schnellfragen aus dem Handy-Speicher; kaputte Daten -> Standardfragen
export function readQuestions(storage) {
  try {
    const list = JSON.parse(storage.getItem('questions'))
    if (Array.isArray(list)) return list
  } catch (e) {}
  return DEFAULT_QUESTIONS.slice()
}
