// Farben zur Auswahl; press ist die dunklere Farbe beim Drücken
export const THEMES = [
  { name: 'Orange', value: 'orange', accent: 0xd97757, press: 0xa8553a },
  { name: 'Blau', value: 'blue', accent: 0x4a8fe0, press: 0x2f66a8 },
  { name: 'Türkis', value: 'teal', accent: 0x2a9d9d, press: 0x1c6f6f },
  { name: 'Grün', value: 'green', accent: 0x3f9f62, press: 0x2b7045 },
  { name: 'Lila', value: 'purple', accent: 0xa273e0, press: 0x744fa6 },
  { name: 'Pink', value: 'pink', accent: 0xdb6398, press: 0xa0446d },
  { name: 'Rot', value: 'red', accent: 0xe05a52, press: 0xa33d37 }
]

// Unbekanntes oder nichts gespeichert -> Orange
export function findTheme(value) {
  return THEMES.find((t) => t.value === value) || THEMES[0]
}
