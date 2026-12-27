// Tasten der QWERTZ-Tastatur mit Position; die Reihen teilen sich die Höhe mit der großen Tastatur
const LETTERS = ['qwertzuiop', 'asdfghjklö', 'yxcvbnmäüß']
const SYMBOLS = ['1234567890', '.,?!:;-()"', "+*/=%€&@'#"]
const PITCH = 31
const LEFT = 5

// action: 'insert' (char), 'layer', 'delete' oder 'send'
export function qwertzKeys(symbols) {
  const keys = []
  ;(symbols ? SYMBOLS : LETTERS).forEach((chars, row) =>
    chars.split('').forEach((char, col) =>
      keys.push({ row, x: LEFT + col * PITCH, w: PITCH - 2, text: char, size: 24, action: 'insert', char })
    )
  )
  const bottom = (x, w, text, size, action, char) => keys.push({ row: 3, x, w, text, size, action, char })
  bottom(6, 56, symbols ? 'abc' : '123', 22, 'layer')
  bottom(64, 86, 'Leer', 22, 'insert', ' ')
  bottom(152, 38, '?', 24, 'insert', '?')
  bottom(192, 62, 'Lösch', 20, 'delete')
  bottom(256, 58, 'Los', 22, 'send')
  return keys
}
