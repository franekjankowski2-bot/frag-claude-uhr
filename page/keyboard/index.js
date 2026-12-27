import { createWidget, widget, align, prop, setStatusBarVisible } from '@zos/ui'
import { replace } from '@zos/router'
import { setPageBrightTime } from '@zos/display'
import { W, COLORS, buttonStyle } from '../../lib/watch'
import { KEYS, createInput } from '../../lib/multitap'

const VISIBLE = 34 // so viele Zeichen passen in die zwei Zeilen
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

    const display = createWidget(widget.TEXT, {
      x: 36, y: 12, w: W - 72, h: 68,
      text: placeholder, text_size: 24, color: COLORS.dim,
      align_h: align.CENTER_H, align_v: align.CENTER_V
    })
    const refresh = () => {
      const t = input.text
      const shown = t.length > VISIBLE ? '…' + t.slice(-VISIBLE) : t
      // Zeilen selbst umbrechen, damit das Ende immer sichtbar ist
      display.setProperty(prop.MORE, {
        x: 36, y: 12, w: W - 72, h: 68,
        text: t ? wrap(shown + '_') : placeholder,
        text_size: 24, color: t ? COLORS.text : COLORS.dim,
        align_h: align.CENTER_H, align_v: align.CENTER_V
      })
    }

    let longPressAt = 0
    const key = (col, row, opts) => {
      const { tap, hold, primary, ...rest } = opts
      createWidget(widget.BUTTON, {
        x: 6 + col * 104, y: 86 + row * 73, w: 100, h: 69,
        ...buttonStyle(primary), text_size: 26, ...rest,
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
    }

    KEYS.forEach((k, i) =>
      key(i % 3, Math.floor(i / 3), {
        text: k.label || k.chars,
        tap: () => input.tap(k, Date.now()),
        hold: () => input.insert(k.digit)
      })
    )
    key(0, 3, { text: 'Lösch', text_size: 24, tap: () => input.backspace(), hold: () => input.clear() })
    key(1, 3, { text: 'Leer', text_size: 24, tap: () => input.insert(' '), hold: () => input.insert('0') })
    key(2, 3, {
      text: 'Los', primary: true,
      tap: () => {
        const question = input.text.trim()
        if (question) replace({ url: 'page/answer/index', params: JSON.stringify({ question, followup }) })
      }
    })
  }
})

function wrap(s) {
  const half = 18
  if (s.length <= half) return s
  const space = s.lastIndexOf(' ', half)
  const cut = space >= s.length - half && space > 0 ? space : half
  return s.slice(0, cut) + '\n' + s.slice(cut).trim()
}
