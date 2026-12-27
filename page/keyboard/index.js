import { createWidget, deleteWidget, widget, align, prop, setStatusBarVisible } from '@zos/ui'
import { replace } from '@zos/router'
import { setPageBrightTime } from '@zos/display'
import { localStorage } from '@zos/storage'
import { COLORS, buttonStyle } from '../../lib/watch'
import { KEYS, createInput } from '../../lib/multitap'
import { qwertzKeys } from '../../lib/qwertz'

const LINE = 14 // so viele Zeichen passen in eine der zwei Zeilen
const VISIBLE = 2 * LINE - 2
const TEXT_BOX = { x: 28, y: 12, w: 200, h: 68 }
let followup = false

Page({
  onInit(params) {
    try {
      followup = !!JSON.parse(params).followup
    } catch (e) {
      followup = false
    }
  },
  build() {
    setStatusBarVisible(false)
    setPageBrightTime({ brightTime: 60000 })
    const input = createInput()
    const placeholder = followup ? 'Weiterfragen …' : 'Deine Frage …'
    let big = localStorage.getItem('keyboard', 'qwertz') === 'big'
    let symbols = false
    let widgets = []
    let longPressAt = 0

    const display = createWidget(widget.TEXT, {
      ...TEXT_BOX,
      text: placeholder, text_size: 24, color: COLORS.dim,
      align_h: align.CENTER_H, align_v: align.CENTER_V
    })
    const refresh = () => {
      const t = input.text
      const shown = t.length > VISIBLE ? '…' + t.slice(-VISIBLE) : t
      // Zeilen selbst umbrechen, damit das Ende immer sichtbar ist
      display.setProperty(prop.MORE, {
        ...TEXT_BOX,
        text: t ? wrap(shown + '_') : placeholder,
        text_size: 24, color: t ? COLORS.text : COLORS.dim,
        align_h: align.CENTER_H, align_v: align.CENTER_V
      })
    }
    const send = () => {
      const question = input.text.trim()
      if (question) replace({ url: 'page/answer/index', params: JSON.stringify({ question, followup }) })
    }

    const key = ({ tap, hold, primary, ...rest }) => {
      widgets.push(
        createWidget(widget.BUTTON, {
          ...buttonStyle(primary), ...rest,
          click_func: () => {
            // Loslassen nach langem Druck darf nicht zusätzlich als Tippen zählen
            if (Date.now() - longPressAt < 400) return
            tap()
            refresh()
          },
          longpress_func: () => {
            if (!hold) return
            longPressAt = Date.now()
            hold()
            refresh()
          }
        })
      )
    }
    const rowY = (row) => ({ y: 86 + row * 73, h: 69 })

    const drawBig = () => {
      const cell = (col, row) => ({ x: 6 + col * 104, w: 100, ...rowY(row), text_size: 26 })
      KEYS.forEach((k, i) =>
        key({
          ...cell(i % 3, Math.floor(i / 3)), text: k.label || k.chars,
          tap: () => input.tap(k, Date.now()), hold: () => input.insert(k.digit)
        })
      )
      key({ ...cell(0, 3), text: 'Lösch', text_size: 24, tap: () => input.backspace(), hold: () => input.clear() })
      key({ ...cell(1, 3), text: 'Leer', text_size: 24, tap: () => input.insert(' '), hold: () => input.insert('0') })
      key({ ...cell(2, 3), text: 'Los', primary: true, tap: send })
    }
    const drawQwertz = () => {
      const actions = {
        insert: (k) => input.insert(k.char),
        delete: () => input.backspace(),
        send,
        layer: () => {
          symbols = !symbols
          redraw()
        }
      }
      qwertzKeys(symbols).forEach((k) =>
        key({
          x: k.x, w: k.w, ...rowY(k.row), radius: k.w < 40 ? 8 : 18, text: k.text, text_size: k.size,
          primary: k.action === 'send',
          tap: () => actions[k.action](k),
          hold: k.action === 'delete' ? () => input.clear() : undefined
        })
      )
    }
    const draw = () => {
      widgets.forEach((w) => deleteWidget(w))
      widgets = []
      // Wechselt zwischen QWERTZ und den großen Tasten, der Text bleibt stehen
      key({
        x: 232, y: 20, w: 56, h: 54, radius: 14, text: big ? 'qwe' : 'groß', text_size: 20,
        tap: () => {
          big = !big
          symbols = false
          localStorage.setItem('keyboard', big ? 'big' : 'qwertz')
          redraw()
        }
      })
      if (big) drawBig()
      else drawQwertz()
    }
    // Erst nach dem Tastendruck neu zeichnen: Die gedrückte Taste wird dabei selbst gelöscht
    const redraw = () => setTimeout(draw, 20)
    draw()
  }
})

function wrap(s) {
  if (s.length <= LINE) return s
  const space = s.lastIndexOf(' ', LINE)
  const cut = space >= s.length - LINE && space > 0 ? space : LINE
  return s.slice(0, cut) + '\n' + s.slice(cut).trim()
}
