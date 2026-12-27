import { WORD_LIST, NEXT } from './words'

const KEY = 'typed'
const MAX_TYPED = 150
const COUNT = 3

// ä = a, ö = o, ü = u, ß = s: „fur“ findet auch „für“
function fold(word) {
  return word.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
}

let folded = null
function dictionary() {
  if (!folded) folded = WORD_LIST.map((word) => ({ word, key: fold(word) }))
  return folded
}

export function lastWord(text) {
  return /[^\s.,?!:;()"]*$/.exec(text)[0]
}

// Selbst getippte Wörter: { Wort: Anzahl }
export function readTyped(storage) {
  try {
    const typed = JSON.parse(storage.getItem(KEY, ''))
    if (typed && typeof typed === 'object' && !Array.isArray(typed)) return typed
  } catch (e) {}
  return {}
}

export function learnWords(storage, question) {
  const typed = readTyped(storage)
  question.split(/[\s.,?!:;()"]+/).forEach((word) => {
    if (word.length < 3 || /\d/.test(word)) return
    const known = dictionary().find((d) => d.word.toLowerCase() === word.toLowerCase())
    const name = known ? known.word : word
    typed[name] = (Object.prototype.hasOwnProperty.call(typed, name) ? typed[name] : 0) + 1
  })
  const names = Object.keys(typed)
  if (names.length > MAX_TYPED) {
    names.sort((a, b) => typed[a] - typed[b]).slice(0, names.length - MAX_TYPED).forEach((n) => delete typed[n])
  }
  storage.setItem(KEY, JSON.stringify(typed))
}

export function clearTyped(storage) {
  storage.setItem(KEY, '{}')
}

// Höchstens drei Vorschläge für das Wort, das gerade getippt wird, oder für das nächste
export function suggest(text, typed) {
  const part = lastWord(text)
  if (!part) {
    if (text && !/\s$/.test(text)) return []
    const before = lastWord(text.trim()).toLowerCase()
    if (text.trim() && !before) return []
    return Object.prototype.hasOwnProperty.call(NEXT, before) ? NEXT[before] : []
  }
  const key = fold(part)
  const result = []
  const add = (word) => {
    const lower = word.toLowerCase()
    if (result.length < COUNT && lower !== part.toLowerCase() && !result.some((r) => r.toLowerCase() === lower)) {
      result.push(word)
    }
  }
  // Unbekannte Wörter erst ab dem zweiten Mal, damit Tippfehler nicht gleich vorgeschlagen werden
  Object.keys(typed)
    .filter((w) => typed[w] > 1 && fold(w).indexOf(key) === 0)
    .sort((a, b) => typed[b] - typed[a])
    .slice(0, 2)
    .forEach(add)
  const list = dictionary()
  for (let i = 0; i < list.length && result.length < COUNT; i++) {
    if (list[i].key.indexOf(key) === 0) add(list[i].word)
  }
  return result
}
