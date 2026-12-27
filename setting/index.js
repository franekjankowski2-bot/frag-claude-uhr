import { MODELS, STYLES, currentModel, currentStyle, readQuestions, GAP_QUESTIONS } from '../lib/defaults'
import { hasGap } from '../lib/quick'
import { THEMES, findTheme } from '../lib/themes'

const card = { background: '#fff', borderRadius: '12px', padding: '14px', marginBottom: '14px' }
const heading = { fontSize: '16px', fontWeight: 'bold', marginBottom: '8px' }
const hint = { fontSize: '13px', color: '#666', marginTop: '6px' }
const field = { border: '1px solid #ccc', borderRadius: '8px', padding: '8px', fontSize: '14px', color: '#222' }

AppSettingsPage({
  build({ settingsStorage: storage }) {
    const model = currentModel(storage)
    const questions = readQuestions(storage)
    const save = (list) => storage.setItem('questions', JSON.stringify(list))
    const theme = findTheme(storage.getItem('theme'))
    const place = storage.getItem('place') || ''
    const styleText = storage.getItem('styleText') || ''
    const line = (text, style) => View({ style }, [Text({}, text)])

    const keyCard = (provider, name, storageKey, placeholder, info) => {
      const key = storage.getItem(storageKey) || ''
      const needed = model.provider === provider
      return View({ style: card }, [
        line(`${name}-Key${needed ? '' : ' (gerade nicht nötig)'}`, heading),
        TextInput({
          label: key ? 'Key ändern (hier tippen)' : 'Key eintragen (hier tippen)',
          placeholder,
          labelStyle: field,
          subStyle: { display: 'none' },
          onChange: (v) => storage.setItem(storageKey, (v || '').trim())
        }),
        line(key ? `Gespeichert, endet auf …${key.slice(-4)}` : 'Noch kein Key gespeichert.', hint),
        line(info, hint)
      ])
    }

    return View({ style: { padding: '16px', background: '#f3f0ea' } }, [
      View({ style: card }, [
        line('Welche KI soll antworten?', heading),
        Select({
          label: model.name,
          title: 'Modell wählen',
          options: MODELS.map(({ name, value }) => ({ name, value })),
          value: model.value,
          onChange: (v) => {
            const value = Array.isArray(v) ? v[0] : v
            if (MODELS.some((m) => m.value === value)) storage.setItem('model', value)
          }
        })
      ]),
      keyCard('gemini', 'Gemini', 'geminiKey', 'Gemini-Key einfügen',
        'Nur für Gemini. Den Key gibt es ohne Kreditkarte auf https://aistudio.google.com/apikey (Google verlangt ein Alter ab 18).'),
      keyCard('claude', 'Claude', 'apiKey', 'sk-ant-…',
        'Nur für die Claude-Modelle. Den Key gibt es auf https://platform.claude.com, dort brauchst du Guthaben.'),
      View({ style: card }, [
        line('Ort für das Wetter', heading),
        TextInput({
          label: place || 'Ort eintragen (hier tippen)',
          placeholder: 'z. B. Berlin',
          labelStyle: field,
          subStyle: { display: 'none' },
          onChange: (v) => storage.setItem('place', (v || '').trim())
        }),
        line('Der Ort geht nur bei Wetterfragen an open-meteo.com und an die gewählte KI. Wetterdaten: open-meteo.com (CC BY 4.0).', hint)
      ]),
      View({ style: card }, [
        line('Wie soll die KI antworten?', heading),
        Select({
          label: currentStyle(storage).name,
          title: 'Stil wählen',
          options: STYLES.map(({ name, value }) => ({ name, value })),
          value: currentStyle(storage).value,
          onChange: (v) => {
            const value = Array.isArray(v) ? v[0] : v
            if (STYLES.some((s) => s.value === value)) storage.setItem('style', value)
          }
        }),
        TextInput({
          label: styleText || 'Eigener Wunsch, freiwillig (hier tippen)',
          placeholder: 'z. B. Rede wie ein Pirat',
          labelStyle: { ...field, marginTop: '8px' },
          subStyle: { display: 'none' },
          onChange: (v) => storage.setItem('styleText', (v || '').trim().slice(0, 200))
        }),
        line('Zum Löschen den Text leer machen und speichern.', hint)
      ]),
      View({ style: card }, [
        line('Farbe auf der Uhr', heading),
        View({ style: { height: '14px', borderRadius: '7px', marginBottom: '8px', background: '#' + theme.accent.toString(16).padStart(6, '0') } }, []),
        Select({
          label: theme.name,
          title: 'Farbe wählen',
          options: THEMES.map(({ name, value }) => ({ name, value })),
          value: theme.value,
          onChange: (v) => {
            const value = Array.isArray(v) ? v[0] : v
            if (THEMES.some((t) => t.value === value)) storage.setItem('theme', value)
          }
        }),
        line('Die Farbe ändert sich, wenn du die App auf der Uhr neu öffnest.', hint)
      ]),
      View({ style: card }, [
        line('Schnellfragen', heading),
        ...questions.map((q, i) =>
          View({ style: { marginBottom: '10px' } }, [
            TextInput({
              label: '',
              value: q,
              subStyle: field,
              onChange: (v) => {
                const text = (v || '').trim()
                if (text) save(questions.map((old, j) => (j === i ? text : old)))
              }
            }),
            Button({
              label: 'Löschen',
              style: { fontSize: '12px', background: '#eee', color: '#a33', marginTop: '4px' },
              onClick: () => save(questions.filter((_, j) => j !== i))
            })
          ])
        ),
        TextInput({
          label: '+ Neue Schnellfrage (hier tippen)',
          labelStyle: { ...field, borderStyle: 'dashed' },
          subStyle: { display: 'none' },
          onChange: (v) => {
            const text = (v || '').trim()
            if (text) save(questions.concat(text))
          }
        }),
        ...(questions.some(hasGap)
          ? []
          : [
              Button({
                label: 'Beispiele mit Lücke hinzufügen',
                style: { fontSize: '14px', background: '#eee', color: '#222', marginTop: '8px' },
                onClick: () => save(questions.concat(GAP_QUESTIONS))
              })
            ]),
        line('Mit … machst du eine Lücke, zum Beispiel „Rezept für …“. Auf der Uhr tippst du dann nur das fehlende Wort.', hint),
        line('Auf der Uhr stehen Fragen mit Lücke oben, darunter die anderen. Was du oft antippst, rutscht jeweils nach oben.', hint),
        line('Änderungen erscheinen, wenn du die App auf der Uhr neu öffnest.', hint)
      ])
    ])
  }
})
