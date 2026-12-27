export const DEFAULT_QUESTIONS = [
  'Gib mir einen Motivationsspruch',
  'Erzähl mir einen kurzen Witz',
  'Nenn mir einen spannenden Fakt',
  'Was kann ich schnell und gesund kochen?',
  'Gib mir eine 5-Minuten-Übung'
]

export const MODELS = [
  { name: 'Opus 5.6 (schlauste Antworten)', value: 'claude-opus-5-6' },
  { name: 'Sonnet 5.6 (halber Preis)', value: 'claude-sonnet-5-6' },
  { name: 'Haiku 5.5 (am günstigsten)', value: 'claude-haiku-5-5' }
]
export const DEFAULT_MODEL = MODELS[0].value

// Liest die Schnellfragen aus dem Handy-Speicher; kaputte Daten -> Standardfragen
export function readQuestions(storage) {
  try {
    const list = JSON.parse(storage.getItem('questions'))
    if (Array.isArray(list)) return list
  } catch (e) {}
  return DEFAULT_QUESTIONS.slice()
}
