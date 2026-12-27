// Letzte Fragen und Antworten, gespeichert auf der Uhr und deshalb ohne Handy lesbar
const KEY = 'recent'
const MAX = 20

export function readRecent(storage) {
  try {
    const list = JSON.parse(storage.getItem(KEY, ''))
    if (Array.isArray(list)) return list
  } catch (e) {}
  return []
}

export function addRecent(storage, question, answer) {
  storage.setItem(KEY, JSON.stringify([{ question, answer }].concat(readRecent(storage)).slice(0, MAX)))
}

export function clearRecent(storage) {
  storage.setItem(KEY, '[]')
}
