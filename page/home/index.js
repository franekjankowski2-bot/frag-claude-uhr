import { createWidget, deleteWidget, widget, align, setStatusBarVisible } from '@zos/ui'
import { push } from '@zos/router'
import { localStorage } from '@zos/storage'
import { W, COLORS, buttonStyle, shorten, askPhone, applyTheme } from '../../lib/watch'
import { DEFAULT_QUESTIONS } from '../../lib/defaults'
import { hasGap, countUse, sortByUse } from '../../lib/quick'

let widgets = []
let alive = false

function draw(questions) {
  widgets.forEach((w) => deleteWidget(w))
  widgets = []
  const add = (type, opts) => widgets.push(createWidget(type, opts))

  add(widget.TEXT, {
    x: 40, y: 18, w: W - 80, h: 44,
    text: 'Frag KI', text_size: 30, color: COLORS.accent,
    align_h: align.CENTER_H, align_v: align.CENTER_V
  })
  add(widget.BUTTON, {
    x: 16, y: 72, w: 204, h: 72,
    ...buttonStyle(true), text: 'Frage tippen', text_size: 28,
    click_func: () => push({ url: 'page/keyboard/index', params: JSON.stringify({ followup: false }) })
  })
  add(widget.BUTTON, {
    x: 226, y: 72, w: 78, h: 72,
    ...buttonStyle(false), text: 'Tier', text_size: 26, color: COLORS.accent,
    click_func: () => push({ url: 'page/pet/index' })
  })
  let y = 158
  sortByUse(localStorage, questions).forEach((q) => {
    const gap = hasGap(q)
    add(widget.BUTTON, {
      x: 16, y, w: W - 32, h: 64,
      ...buttonStyle(false), text_size: 24,
      // Fragen mit Lücke farbig, weil „…“ auch am Ende gekürzter Fragen steht
      ...(gap ? { color: COLORS.accent } : {}),
      text: shorten(q),
      click_func: () => {
        try {
          countUse(localStorage, q, questions)
        } catch (e) {}
        if (gap) push({ url: 'page/keyboard/index', params: JSON.stringify({ template: q }) })
        else push({ url: 'page/answer/index', params: JSON.stringify({ question: q, followup: false }) })
      }
    })
    y += 74
  })
  add(widget.BUTTON, {
    x: 16, y, w: W - 32, h: 64,
    ...buttonStyle(false), text_size: 24, color: COLORS.accent, text: 'Letzte Antworten',
    click_func: () => push({ url: 'page/history/index' })
  })
  y += 74
  // Platz unten, damit die letzte Taste nicht in der runden Ecke liegt
  add(widget.TEXT, { x: 0, y, w: W, h: 40, text: ' ' })
}

function savedQuestions() {
  try {
    const list = JSON.parse(localStorage.getItem('questions', ''))
    if (Array.isArray(list)) return list
  } catch (e) {}
  return DEFAULT_QUESTIONS
}

Page({
  build() {
    alive = true
    widgets = []
    setStatusBarVisible(false)
    applyTheme(localStorage)
    const shown = savedQuestions()
    draw(shown)
    askPhone({ method: 'QUESTIONS' }, 15000)
      .then(({ questions, theme }) => {
        const json = JSON.stringify(questions)
        if (json === JSON.stringify(shown) && theme === localStorage.getItem('theme', 'orange')) return
        localStorage.setItem('questions', json)
        localStorage.setItem('theme', theme)
        if (!alive) return
        applyTheme(localStorage)
        draw(questions)
      })
      .catch(() => {}) // ohne Handy bleiben Fragen und Farbe vom letzten Mal
  },
  onDestroy() {
    alive = false
  }
})
