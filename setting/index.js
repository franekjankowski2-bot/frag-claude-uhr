import { MODELS, DEFAULT_MODEL, readQuestions } from '../lib/defaults'

const card = { background: '#fff', borderRadius: '12px', padding: '14px', marginBottom: '14px' }
const heading = { fontSize: '16px', fontWeight: 'bold', marginBottom: '8px' }
const hint = { fontSize: '13px', color: '#666', marginTop: '6px' }
const field = { border: '1px solid #ccc', borderRadius: '8px', padding: '8px', fontSize: '14px', color: '#222' }

AppSettingsPage({
  build({ settingsStorage: storage }) {
    const key = storage.getItem('apiKey') || ''
    const model = storage.getItem('model') || DEFAULT_MODEL
    const questions = readQuestions(storage)
    const save = (list) => storage.setItem('questions', JSON.stringify(list))
    const line = (text, style) => View({ style }, [Text({}, text)])

    return View({ style: { padding: '16px', background: '#f3f0ea' } }, [
      View({ style: card }, [
        line('Claude-API-Key', heading),
        TextInput({
          label: key ? 'Key ändern (hier tippen)' : 'Key eintragen (hier tippen)',
          placeholder: 'sk-ant-…',
          labelStyle: field,
          subStyle: { display: 'none' },
          onChange: (v) => storage.setItem('apiKey', (v || '').trim())
        }),
        line(key ? `Gespeichert, endet auf …${key.slice(-4)}` : 'Noch kein Key gespeichert.', hint)
      ]),
      View({ style: card }, [
        line('Modell', heading),
        Select({
          label: (MODELS.find((m) => m.value === model) || MODELS[0]).name,
          title: 'Modell wählen',
          options: MODELS,
          value: model,
          onChange: (v) => {
            const value = Array.isArray(v) ? v[0] : v
            if (MODELS.some((m) => m.value === value)) storage.setItem('model', value)
          }
        })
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
        line('Änderungen erscheinen, wenn du die App auf der Uhr neu öffnest.', hint)
      ])
    ])
  }
})
