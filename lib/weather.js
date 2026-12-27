// Wetter von open-meteo.com (kostenlos für private Nutzung, ohne Key, Daten unter CC BY 4.0)
const DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag']
const TIMEOUT = 8000
const PATTERN =
  /wetter|\bregen|\bregne|\bschnei|schnee|sonnig|sonne schein|scheint die sonne|gewitter|temperatur|wie (warm|kalt|heiß)|grad (hat|ist|wird|sind)|wieviel grad|wie viel grad|jacke|regenschirm|\bweather\b/i

export function isWeatherQuestion(text) {
  return PATTERN.test(text || '')
}

// Wettercodes der WMO
function describe(code) {
  if (code === 0) return 'klar'
  if (code <= 2) return 'leicht bewölkt'
  if (code === 3) return 'bedeckt'
  if (code <= 48) return 'Nebel'
  if (code <= 57) return 'Nieselregen'
  if (code <= 67) return 'Regen'
  if (code <= 77) return 'Schnee'
  if (code <= 82) return 'Regenschauer'
  if (code <= 86) return 'Schneeschauer'
  return 'Gewitter'
}

function dayName(iso, index) {
  const [y, m, d] = iso.split('-').map(Number)
  const name = DAYS[new Date(y, m - 1, d).getDay()]
  return index === 0 ? `Heute (${name})` : index === 1 ? `Morgen (${name})` : name
}

export function formatWeather(place, data) {
  const now = data.current
  const days = data.daily
  const lines = [
    `Wetter in ${place}: jetzt ${Math.round(now.temperature_2m)} °C, gefühlt ${Math.round(now.apparent_temperature)} °C, ` +
      `${describe(now.weather_code)}, Wind ${Math.round(now.wind_speed_10m)} km/h.`
  ]
  days.time.forEach((iso, i) =>
    lines.push(
      `${dayName(iso, i)}: ${describe(days.weather_code[i])}, ${Math.round(days.temperature_2m_min[i])} bis ` +
        `${Math.round(days.temperature_2m_max[i])} °C, Regenrisiko ${days.precipitation_probability_max[i]} %.`
    )
  )
  return lines.join(' ')
}

async function getJson(fetchFn, url) {
  let timer
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), TIMEOUT)
  })
  try {
    const res = await Promise.race([fetchFn({ url, method: 'GET' }), limit])
    const data = typeof res.body === 'string' ? JSON.parse(res.body) : res.body
    if ((res.status && res.status !== 200) || !data || data.error) throw new Error('weather')
    return data
  } finally {
    clearTimeout(timer)
  }
}

// Hinweis für die KI: echte Wetterdaten oder der Grund, warum es keine gibt. Wirft nie
export async function weatherNote({ storage, fetchFn }) {
  const wanted = (storage.getItem('place') || '').trim()
  if (!wanted) {
    return 'Aktuelle Wetterdaten fehlen, weil noch kein Ort eingetragen ist. Sag bei Wetterfragen: Trag deinen Ort in der Zepp-App in den Einstellungen von Frag KI ein.'
  }
  try {
    let spot
    try {
      spot = JSON.parse(storage.getItem('placeSpot'))
    } catch (e) {}
    if (!spot || spot.wanted !== wanted) {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(wanted)}&count=1&language=de&format=json`
      const hit = ((await getJson(fetchFn, url)).results || [])[0]
      if (!hit) return `Der eingetragene Ort "${wanted}" wurde nicht gefunden. Sag, dass die Schreibweise in den Einstellungen geprüft werden soll.`
      spot = { wanted, name: hit.name, lat: hit.latitude, lon: hit.longitude }
      storage.setItem('placeSpot', JSON.stringify(spot))
    }
    const data = await getJson(
      fetchFn,
      `https://api.open-meteo.com/v1/forecast?latitude=${spot.lat}&longitude=${spot.lon}` +
        '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m' +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
        '&timezone=auto&forecast_days=7'
    )
    return `Nutze für Wetterfragen diese aktuellen Daten. ${formatWeather(spot.name, data)} Für andere Orte hast du keine Daten.`
  } catch (e) {
    return 'Der Wetterdienst ist gerade nicht erreichbar. Sag das bei Wetterfragen und rate nicht.'
  }
}
