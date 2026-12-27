// QWERTZ-Tastatur, breiter als der Bildschirm: Sichtbar sind 6 von 10 Spalten, Wischen zeigt den Rest.
// Die zwei mittleren Spalten sind auf beiden Seiten da, das spart Wischen.
const LETTERS = ['qwertzuiop', 'asdfghjklö', 'yxcvbnmäüß']
const SYMBOLS = ['1234567890', '.,?!:;-()"', "+*/=%€&@'#"]
export const COLUMNS = 6
const TOTAL = 10
const PITCH = 52
const LEFT = 5

// Feste Plätze der Buchstabentasten, Reihe für Reihe
export const SLOTS = []
for (let row = 0; row < 3; row++) {
  for (let col = 0; col < COLUMNS; col++) SLOTS.push({ row, x: LEFT + col * PITCH, w: PITCH - 2 })
}

// Zeichen für diese Plätze in derselben Reihenfolge
export function visibleChars(symbols, right) {
  const from = right ? TOTAL - COLUMNS : 0
  return (symbols ? SYMBOLS : LETTERS).map((row) => row.slice(from, from + COLUMNS)).join('').split('')
}

export const BOTTOM = {
  layer: { row: 3, x: 6, w: 54, text_size: 22 },
  side: { row: 3, x: 62, w: 48, text_size: 32 },
  space: { row: 3, x: 112, w: 78, text_size: 22 },
  remove: { row: 3, x: 192, w: 62, text_size: 20 },
  send: { row: 3, x: 256, w: 58, text_size: 22 }
}
