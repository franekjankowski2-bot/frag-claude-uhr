import { findTheme } from './themes'

export const W = 320
export const COLORS = {
  text: 0xf5f1ea,
  dim: 0xa8a29a,
  accent: 0xd97757,
  accentPress: 0xa8553a,
  key: 0x2e2c29,
  keyPress: 0x57534d
}

// Jede Seite ruft das vor dem Zeichnen auf; die Farbe kommt aus den Einstellungen auf dem Handy
export function applyTheme(storage) {
  const theme = findTheme(storage.getItem('theme', ''))
  COLORS.accent = theme.accent
  COLORS.accentPress = theme.press
}

export function buttonStyle(primary) {
  return {
    radius: 18,
    color: COLORS.text,
    normal_color: primary ? COLORS.accent : COLORS.key,
    press_color: primary ? COLORS.accentPress : COLORS.keyPress
  }
}

const MAX_LABEL = 20
export function shorten(text, max = MAX_LABEL) {
  return text.length > max ? text.slice(0, max - 1).trim() + '…' : text
}

// Anfrage ans Handy mit eigener Zeitgrenze: ohne Bluetooth würde sie sonst ewig warten
export function askPhone(data, ms) {
  const { messageBuilder } = getApp()._options.globalData
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms)
    messageBuilder.request(data, { timeout: ms }).then(
      (r) => {
        clearTimeout(timer)
        resolve(r)
      },
      (e) => {
        clearTimeout(timer)
        reject(e)
      }
    )
  })
}
