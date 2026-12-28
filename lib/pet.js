// Haustier: reine Spiellogik, der Zustand liegt auf der Uhr. Es kann nicht sterben, nur traurig werden
const KEY = 'pet'
const QUARTER = 15 * 60 * 1000
const MAX_QUARTERS = 4 * 96 // mehr als 4 Tage Abwesenheit zählen nicht zusätzlich
const MAX_TREATS = 20
const PET_PAUSE = 10 * 60 * 1000
export const STEPS_PER_TREAT = 500
export const MAX_NAME = 12

export const KINDS = [
  { value: 'cat', name: 'Katze', pet: 'Mia' },
  { value: 'dog', name: 'Hund', pet: 'Bello' },
  { value: 'dragon', name: 'Drache', pet: 'Fauch' }
]

const limit = (n) => Math.max(0, Math.min(100, n))

function dayKey(now) {
  const d = new Date(now)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

export function isNight(now) {
  const h = new Date(now).getHours()
  return h >= 22 || h < 7
}

export function readPet(storage) {
  try {
    const p = JSON.parse(storage.getItem(KEY, ''))
    if (p && KINDS.some((k) => k.value === p.kind)) return p
  } catch (e) {}
  return null
}

export function savePet(storage, pet) {
  storage.setItem(KEY, JSON.stringify(pet))
}

export function removePet(storage) {
  storage.setItem(KEY, '')
}

export function createPet(kind, now, steps) {
  return {
    kind,
    name: KINDS.find((k) => k.value === kind).pet,
    born: now,
    last: now,
    day: dayKey(now),
    steps: steps || 0, // schon belohnte Schritte von heute
    food: 60,
    joy: 70,
    treats: 5,
    xp: 0,
    stroked: 0,
    talks: 0
  }
}

// Lässt die Zeit vergehen und belohnt neue Schritte. Nachts schläft das Tier und braucht nichts
export function advance(old, now, steps) {
  const pet = { ...old }
  let earned = 0
  if (now < pet.last) pet.last = now
  const quarters = Math.floor((now - pet.last) / QUARTER)
  for (let i = 1; i <= Math.min(quarters, MAX_QUARTERS); i++) {
    if (isNight(pet.last + i * QUARTER)) continue
    pet.food = limit(pet.food - 1)
    pet.joy = limit(pet.joy - 0.75)
  }
  pet.last += quarters * QUARTER

  if (pet.day !== dayKey(now)) {
    pet.day = dayKey(now)
    pet.steps = 0
    pet.treats = Math.min(MAX_TREATS, pet.treats + 2)
  }
  if (steps > pet.steps) {
    earned = Math.floor(steps / STEPS_PER_TREAT) - Math.floor(pet.steps / STEPS_PER_TREAT)
    pet.steps = steps
    pet.treats = Math.min(MAX_TREATS, pet.treats + earned)
    pet.joy = limit(pet.joy + earned * 3)
    pet.xp += earned
  }
  return { pet, earned }
}

export function mood(pet, now) {
  if (isNight(now)) return 'sleep'
  if (Math.min(pet.food, pet.joy) < 25) return 'sad'
  return pet.food + pet.joy >= 120 ? 'happy' : 'ok'
}

export function level(pet) {
  return Math.floor(Math.sqrt(pet.xp / 5)) + 1
}

export function ageInDays(pet, now) {
  const start = new Date(pet.born)
  const end = new Date(now)
  start.setHours(0, 0, 0, 0)
  end.setHours(0, 0, 0, 0)
  return Math.max(1, Math.round((end - start) / 86400000) + 1)
}

// Aktionen geben { pet, text, eats } zurück
export function feed(pet) {
  if (pet.food > 90) return { pet, text: 'Puh, ich bin satt!' }
  if (pet.treats < 1) return { pet, text: `Keine Kekse mehr! Für ${STEPS_PER_TREAT} Schritte gibt es einen.` }
  return {
    pet: { ...pet, treats: pet.treats - 1, food: limit(pet.food + 20), joy: limit(pet.joy + 2), xp: pet.xp + 1 },
    text: 'Mampf! Lecker!',
    eats: true
  }
}

export function stroke(pet, now) {
  const text = { cat: 'Schnurrr …', dog: 'Wuff! Mehr davon!', dragon: 'Hihi, das kitzelt!' }[pet.kind]
  if (now >= pet.stroked && now - pet.stroked < PET_PAUSE) return { pet, text }
  return { pet: { ...pet, joy: limit(pet.joy + 10), xp: pet.xp + 1, stroked: now }, text }
}

export function talked(pet) {
  return { ...pet, joy: limit(pet.joy + 8), xp: pet.xp + 1, talks: pet.talks + 1 }
}

export function rename(pet, name) {
  const clean = name.trim().slice(0, MAX_NAME)
  return clean ? { ...pet, name: clean.charAt(0).toUpperCase() + clean.slice(1) } : pet
}

const LINES = {
  happy: ['Schön, dass du da bist!', 'Heute ist ein guter Tag!', 'Gehen wir raus?', 'Du bist mein Lieblingsmensch!'],
  ok: ['Na, was machen wir?', 'Erzähl mir was!', 'Mir ist ein bisschen langweilig.'],
  sleep: ['Psst … ich schlafe.', 'Zzz … Kekse … zzz']
}

export function line(pet, now, pick = Math.random()) {
  const m = mood(pet, now)
  if (m === 'sad') return pet.food <= pet.joy ? 'Ich habe Hunger …' : 'Ich habe dich vermisst …'
  return LINES[m][Math.floor(pick * LINES[m].length)]
}

// Rolle für die KI. Es gehen nur Name, Tierart und Stimmung ans Handy, keine Schritte
export function persona({ name, kind, mood: feeling }) {
  const animal = (KINDS.find((k) => k.value === kind) || KINDS[0]).name
  const state = { happy: 'fröhlich', ok: 'zufrieden', sad: 'etwas traurig oder hungrig', sleep: 'verschlafen' }[feeling] || 'zufrieden'
  const safeName = String(name || '').replace(/[^\p{L}\p{N} -]/gu, '').slice(0, MAX_NAME) || 'Haustier'
  return (
    `Du spielst das kleine virtuelle Haustier "${safeName}" auf der Uhr des Nutzers. Tierart: ${animal}. ` +
    `Du bist gerade ${state}. Sprich in der Ich-Form, herzlich, frech und lustig, in höchstens 25 Wörtern. ` +
    'Beantworte echte Fragen trotzdem richtig. Mach dem Nutzer nie ein schlechtes Gewissen. Klingt jemand ernsthaft ' +
    'traurig oder in Not, sei liebevoll und rate, mit einem vertrauten Menschen darüber zu reden.'
  )
}
