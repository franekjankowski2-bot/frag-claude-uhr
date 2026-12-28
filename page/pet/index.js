import { createWidget, deleteWidget, widget, align, prop, text_style, setStatusBarVisible } from '@zos/ui'
import { push } from '@zos/router'
import { localStorage } from '@zos/storage'
import { setPageBrightTime } from '@zos/display'
import { Step } from '@zos/sensor'
import { W, COLORS, buttonStyle, applyTheme } from '../../lib/watch'
import {
  KINDS, STEPS_PER_TREAT, readPet, savePet, removePet, createPet, advance, mood, level, ageInDays, feed, stroke, line
} from '../../lib/pet'

const TICK = 600
const BAR = 74
const IMAGE = { x: 85, w: 150, h: 150 }
let widgets = []
let timer = null

function readSteps() {
  try {
    return new Step().getCurrent() || 0
  } catch (e) {
    return 0
  }
}

Page({
  build() {
    applyTheme(localStorage)
    widgets = []
    setStatusBarVisible(false)
    setPageBrightTime({ brightTime: 60000 })

    let pet = null
    let ui = null // Teile der Hauptansicht, die sich ändern
    let eatingUntil = 0
    let tick = 0
    let shownText = ''

    const add = (type, opts) => {
      const w = createWidget(type, opts)
      widgets.push(w)
      return w
    }
    const clear = () => {
      widgets.forEach((w) => deleteWidget(w))
      widgets = []
      ui = null
    }
    const text = (y, h, value, size, color) =>
      add(widget.TEXT, {
        x: 24, y, w: W - 48, h, text: value, text_size: size, color,
        text_style: text_style.WRAP, align_h: align.CENTER_H, align_v: align.CENTER_V
      })
    const button = (x, y, w, h, label, opts) =>
      add(widget.BUTTON, { x, y, w, h, ...buttonStyle(false), text: label, text_size: 22, ...opts })
    // Ansicht erst nach dem Tastendruck wechseln: Die gedrückte Taste wird dabei gelöscht
    const go = (view) => setTimeout(view, 20)

    // Holt den gespeicherten Stand, lässt die Zeit vergehen und speichert
    const load = () => {
      const saved = readPet(localStorage)
      if (!saved) return 0
      const r = advance(saved, Date.now(), readSteps())
      pet = r.pet
      savePet(localStorage, pet)
      return r.earned
    }

    const image = () => {
      const now = Date.now()
      if (now < eatingUntil) return `pet/${pet.kind}_eat.png`
      const m = mood(pet, now)
      return `pet/${pet.kind}_${m}${m !== 'sleep' && tick % 6 === 5 ? '_blink' : ''}.png`
    }
    const refresh = () => {
      const place = (i) => ({ x: i ? 222 : 74, y: 254, w: Math.max(6, Math.round((BAR * (i ? pet.joy : pet.food)) / 100)), h: 14, radius: 7, color: COLORS.accent })
      ui.bars.forEach((b, i) => b.setProperty(prop.MORE, place(i)))
      ui.title.setProperty(prop.MORE, { x: 24, y: 10, w: W - 48, h: 32, text: `${pet.name} · Level ${level(pet)}` })
      ui.feed.setProperty(prop.MORE, { x: 12, y: 280, w: 146, h: 46, text: `Füttern (${pet.treats})` })
    }
    const say = (value) => {
      if (value === shownText) return
      shownText = value
      ui.bubble.setProperty(prop.MORE, { x: 24, y: 42, w: W - 48, h: 54, text: value })
    }
    const act = (action) => {
      load()
      const r = action(pet)
      pet = r.pet
      savePet(localStorage, pet)
      if (r.eats) eatingUntil = Date.now() + 1800
      refresh()
      say(r.text)
    }

    const showMain = () => {
      const earned = load()
      clear()
      const parts = {
        title: text(10, 32, '', 22, COLORS.accent),
        bubble: text(42, 54, '', 20, COLORS.text),
        img: add(widget.IMG, { ...IMAGE, y: 98, src: image() })
      }
      const caption = (x, value) =>
        add(widget.TEXT, { x, y: 248, w: 52, h: 26, text: value, text_size: 18, color: COLORS.dim, align_h: align.LEFT, align_v: align.CENTER_V })
      caption(26, 'Satt')
      caption(170, 'Froh')
      parts.bars = [74, 222].map((x) => {
        add(widget.FILL_RECT, { x, y: 254, w: BAR, h: 14, radius: 7, color: COLORS.key })
        return add(widget.FILL_RECT, { x, y: 254, w: BAR, h: 14, radius: 7, color: COLORS.accent })
      })
      parts.feed = button(12, 280, 146, 46, '', { click_func: () => act(feed) })
      button(162, 280, 146, 46, 'Streicheln', { click_func: () => act((p) => stroke(p, Date.now())) })
      button(12, 330, 146, 46, 'Reden', {
        ...buttonStyle(true),
        click_func: () => push({ url: 'page/keyboard/index', params: JSON.stringify({ pet: true }) })
      })
      button(162, 330, 146, 46, 'Mehr', { click_func: () => go(showMore) })
      ui = parts
      shownText = ''
      refresh()
      say(earned > 0 ? `Toll gelaufen! ${earned} ${earned === 1 ? 'Keks' : 'Kekse'} für mich!` : line(pet, Date.now()))
    }

    const showMore = () => {
      load()
      clear()
      const days = ageInDays(pet, Date.now())
      text(12, 36, pet.name, 26, COLORS.accent)
      text(50, 126,
        `${days === 1 ? 'Seit heute' : 'Seit ' + days + ' Tagen'} bei dir\nLevel ${level(pet)} · ${pet.xp} Punkte\n` +
        `${STEPS_PER_TREAT} Schritte = 1 Keks\nHeute: ${pet.steps} Schritte`, 21, COLORS.text)
      button(30, 184, W - 60, 54, 'Name ändern', {
        click_func: () => push({ url: 'page/keyboard/index', params: JSON.stringify({ petName: true }) })
      })
      button(30, 246, W - 60, 54, 'Neues Tier: lang drücken', {
        text_size: 20,
        click_func: () => {},
        longpress_func: () => {
          removePet(localStorage)
          pet = null
          go(showChoice)
        }
      })
      button(60, 308, W - 120, 54, 'Zurück', { ...buttonStyle(true), click_func: () => go(showMain) })
    }

    const showChoice = () => {
      clear()
      text(12, 40, 'Wer soll bei dir', 24, COLORS.accent)
      text(44, 34, 'einziehen?', 24, COLORS.accent)
      KINDS.forEach((k, i) => {
        const y = 86 + i * 94
        add(widget.IMG, { x: 24, y: y + 4, w: 80, h: 80, src: `pet/${k.value}_small.png` })
        button(116, y + 12, 180, 64, k.name, {
          text_size: 26,
          click_func: () => {
            savePet(localStorage, createPet(k.value, Date.now(), readSteps()))
            go(showMain)
          }
        })
      })
    }

    if (readPet(localStorage)) showMain()
    else showChoice()

    // Kleine Bewegung und Blinzeln; holt auch Änderungen von anderen Seiten (Name, Gespräch)
    const animate = () => {
      tick++
      if (ui) {
        const saved = readPet(localStorage)
        if (saved && (saved.name !== pet.name || saved.talks !== pet.talks)) {
          pet = saved
          refresh()
        }
        ui.img.setProperty(prop.MORE, { ...IMAGE, y: 96 + (tick % 2) * 3, src: image() })
      }
      timer = setTimeout(animate, TICK)
    }
    timer = setTimeout(animate, TICK)
  },
  onDestroy() {
    clearTimeout(timer)
    timer = null
  }
})
