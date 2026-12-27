// Handy-Tastatur wie früher: mehrfach tippen blättert durch die Buchstaben einer Taste
export const KEYS = [
  { chars: '.,?!-', digit: '1', label: '.,?!' },
  { chars: 'abcä', digit: '2' },
  { chars: 'def', digit: '3' },
  { chars: 'ghi', digit: '4' },
  { chars: 'jkl', digit: '5' },
  { chars: 'mnoö', digit: '6' },
  { chars: 'pqrsß', digit: '7' },
  { chars: 'tuvü', digit: '8' },
  { chars: 'wxyz', digit: '9' }
]
export const TAP_MS = 900
export const MAX_LENGTH = 200

export function createInput() {
  let text = ''
  let lastKey = null
  let index = 0
  let lastTime = 0

  const add = (c) => {
    if (text.length < MAX_LENGTH) text += c
  }
  return {
    get text() {
      return text
    },
    tap(key, now) {
      if (key === lastKey && now - lastTime < TAP_MS && text) {
        index = (index + 1) % key.chars.length
        text = text.slice(0, -1) + key.chars[index]
      } else {
        index = 0
        add(key.chars[0])
      }
      lastKey = key
      lastTime = now
    },
    insert(c) {
      lastKey = null
      add(c)
    },
    backspace() {
      lastKey = null
      text = text.slice(0, -1)
    },
    // Ersetzt das angefangene Wort durch einen Vorschlag
    complete(partLength, word) {
      const next = text.slice(0, text.length - partLength) + word + ' '
      if (next.length > MAX_LENGTH) return
      lastKey = null
      text = next
    },
    clear() {
      lastKey = null
      text = ''
    }
  }
}
