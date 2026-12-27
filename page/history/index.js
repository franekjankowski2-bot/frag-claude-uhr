import { createWidget, deleteWidget, widget, align, setStatusBarVisible } from '@zos/ui'
import { push } from '@zos/router'
import { localStorage } from '@zos/storage'
import { W, COLORS, buttonStyle, shorten, applyTheme } from '../../lib/watch'
import { readRecent, clearRecent } from '../../lib/recent'
import { clearTyped } from '../../lib/suggest'

let widgets = []

function draw() {
  widgets.forEach((w) => deleteWidget(w))
  widgets = []
  const add = (type, opts) => widgets.push(createWidget(type, opts))
  const recent = readRecent(localStorage)

  add(widget.TEXT, {
    x: 40, y: 18, w: W - 80, h: 44,
    text: 'Letzte Antworten', text_size: 26, color: COLORS.accent,
    align_h: align.CENTER_H, align_v: align.CENTER_V
  })
  let y = 76
  if (!recent.length) {
    add(widget.TEXT, {
      x: 30, y: 130, w: W - 60, h: 44, text: 'Noch nichts da', text_size: 24, color: COLORS.dim,
      align_h: align.CENTER_H, align_v: align.CENTER_V
    })
    return
  }
  recent.forEach(({ question }, i) => {
    add(widget.BUTTON, {
      x: 16, y, w: W - 32, h: 64, ...buttonStyle(false), text_size: 24, text: shorten(question),
      click_func: () => push({ url: 'page/answer/index', params: JSON.stringify({ saved: i }) })
    })
    y += 74
  })
  // Langer Druck, damit nichts aus Versehen verschwindet
  add(widget.BUTTON, {
    x: 16, y: y + 10, w: W - 32, h: 64, ...buttonStyle(false), text_size: 20, text: 'Alle löschen: lang drücken',
    click_func: () => {},
    longpress_func: () => {
      clearRecent(localStorage)
      clearTyped(localStorage)
      setTimeout(draw, 20)
    }
  })
  add(widget.TEXT, { x: 0, y: y + 84, w: W, h: 40, text: ' ' })
}

Page({
  build() {
    applyTheme(localStorage)
    widgets = []
    setStatusBarVisible(false)
    draw()
  }
})
