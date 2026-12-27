// Schnellfragen: Lücken zum Ausfüllen und Sortieren nach Nutzung
const GAP = /…|\.{3,}|_{2,}/
const KEY = 'usage'

export function hasGap(question) {
  return GAP.test(question)
}

export function fillGap(question, text) {
  return question.replace(GAP, () => text)
}

function readUsage(storage) {
  try {
    const usage = JSON.parse(storage.getItem(KEY, ''))
    if (usage && typeof usage === 'object' && !Array.isArray(usage)) return usage
  } catch (e) {}
  return {}
}

function count(usage, question) {
  return Object.prototype.hasOwnProperty.call(usage, question) ? usage[question] : 0
}

// Zählt eine angetippte Frage; Zähler gelöschter Fragen fallen dabei weg
export function countUse(storage, question, questions) {
  const old = readUsage(storage)
  const usage = {}
  questions.forEach((q) => {
    const n = count(old, q) + (q === question ? 1 : 0)
    if (n) usage[q] = n
  })
  storage.setItem(KEY, JSON.stringify(usage))
}

// Oft genutzte zuerst, bei Gleichstand bleibt die Reihenfolge aus den Einstellungen
export function sortByUse(storage, questions) {
  const usage = readUsage(storage)
  return questions
    .map((q, i) => ({ q, i, n: count(usage, q) }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .map((e) => e.q)
}
