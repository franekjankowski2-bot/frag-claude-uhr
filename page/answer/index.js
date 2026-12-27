import { createWidget, deleteWidget, widget, align, text_style, getTextLayout, setStatusBarVisible } from '@zos/ui'
import { replace, back } from '@zos/router'
import { scrollTo } from '@zos/page'
import { setPageBrightTime, pauseDropWristScreenOff } from '@zos/display'
import { W, COLORS, buttonStyle, askPhone } from '../../lib/watch'

const X = 22
const TEXT_W = W - 2 * X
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
  clear()
  const y = addText(50, request.question, 24, COLORS.dim)
  addText(y + 20, 'Claude denkt nach …', 26, COLORS.accent)
  askPhone({ method: 'ASK', question: request.question, followup: request.followup }, 90000)
    .then((r) => alive && show(r))
    .catch(() => alive && show({ error: 'Keine Antwort vom Handy. Ist Bluetooth an und die Zepp-App offen?' }))
}

function show({ answer, error }) {
  clear()
  let y = addText(50, request.question, 22, COLORS.dim) + 8
  y = addText(y, answer || error, 28, answer ? COLORS.text : COLORS.accent) + 18
  if (answer) {
    y = addButton(y, 'Weiterfragen', true, () =>
      replace({ url: 'page/keyboard/index', params: JSON.stringify({ followup: true }) })
    )
  } else {
    y = addButton(y, 'Nochmal', true, ask)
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
    alive = true
    widgets = []
    setStatusBarVisible(false)
    setPageBrightTime({ brightTime: 120000 })
    pauseDropWristScreenOff({ duration: 120000 })
    ask()
  },
  onDestroy() {
    alive = false
  }
})
