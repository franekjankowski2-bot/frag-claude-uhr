import { createWidget, deleteWidget, widget, align, text_style, getTextLayout, setStatusBarVisible } from '@zos/ui'
import { replace, back } from '@zos/router'
import { scrollTo } from '@zos/page'
import { setPageBrightTime, pauseDropWristScreenOff } from '@zos/display'
import { localStorage } from '@zos/storage'
import { W, COLORS, buttonStyle, askPhone, applyTheme } from '../../lib/watch'
import { readRecent, addRecent } from '../../lib/recent'

const X = 22
const TEXT_W = W - 2 * X
const FOLLOWUPS = [
  { text: 'Kürzer', question: 'Fass das kürzer.' },
  { text: 'Einfacher', question: 'Erklär das einfacher.' },
  { text: 'Mehr dazu', question: 'Erzähl mir mehr dazu.' },
  { text: 'Noch eins', question: 'Gib mir noch ein anderes Beispiel davon.' }
]
let request = { question: '', followup: false }
let widgets = []
let alive = false

function clear() {
  widgets.forEach((w) => deleteWidget(w))
  widgets = []
}

function addText(y, text, size, color, h_align) {
  const { height } = getTextLayout(text, { text_size: size, text_width: TEXT_W, wrapped: 1 })
  const h = height + 8
  widgets.push(
    createWidget(widget.TEXT, {
      x: X, y, w: TEXT_W, h, text, text_size: size, color,
      text_style: text_style.WRAP, align_h: h_align || align.LEFT
    })
  )
  return y + h
}

function addButton(y, text, primary, click_func) {
  widgets.push(
    createWidget(widget.BUTTON, {
      x: 16, y, w: W - 32, h: 64, ...buttonStyle(primary), text, text_size: 26, click_func
    })
  )
  return y + 74
}

function ask() {
  const { question } = request
  clear()
  const y = addText(50, request.question, 24, COLORS.dim)
  addText(y + 20, 'Denkt nach …', 26, COLORS.accent)
  askPhone({ method: 'ASK', question: request.question, followup: request.followup }, 90000)
    .then((r) => {
      // Auch merken, wenn die Seite inzwischen zu ist
      if (r.answer) {
        try {
          addRecent(localStorage, question, r.answer)
        } catch (e) {}
      }
      if (alive) show(r)
    })
    .catch(() => alive && show({ error: 'Keine Antwort vom Handy. Ist Bluetooth an und die Zepp-App offen?' }))
}

function show({ answer, error, saved }) {
  clear()
  let y = addText(50, request.question, 22, COLORS.dim) + 8
  y = addText(y, answer || error, 28, answer ? COLORS.text : COLORS.accent) + 18
  if (answer && !saved) {
    FOLLOWUPS.forEach((f, i) => {
      widgets.push(
        createWidget(widget.BUTTON, {
          x: i % 2 ? 163 : 16, y: y + Math.floor(i / 2) * 68, w: 141, h: 60, ...buttonStyle(false),
          text: f.text, text_size: 22,
          click_func: () => {
            request = { question: f.question, followup: true }
            // Erst nach dem Tastendruck: ask() löscht die gedrückte Taste
            setTimeout(ask, 20)
          }
        })
      )
    })
    y += 146
    y = addButton(y, 'Weiterfragen', true, () =>
      replace({ url: 'page/keyboard/index', params: JSON.stringify({ followup: true }) })
    )
  } else if (error) {
    y = addButton(y, 'Nochmal', true, () => setTimeout(ask, 20))
  }
  y = addButton(y, 'Zurück', false, () => back())
  widgets.push(createWidget(widget.TEXT, { x: 0, y, w: W, h: 40, text: ' ' }))
  scrollTo({ y: 0 })
}

Page({
  onInit(params) {
    try {
      request = JSON.parse(params)
    } catch (e) {}
  },
  build() {
    applyTheme(localStorage)
    alive = true
    widgets = []
    setStatusBarVisible(false)
    setPageBrightTime({ brightTime: 120000 })
    pauseDropWristScreenOff({ duration: 120000 })
    if (request.saved === undefined) return ask()
    const entry = readRecent(localStorage)[request.saved]
    if (!entry) return back()
    request = { question: entry.question, followup: false }
    show({ answer: entry.answer, saved: true })
  },
  onDestroy() {
    alive = false
  }
})
