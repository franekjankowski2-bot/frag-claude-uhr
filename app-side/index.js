import { MessageBuilder } from '../shared/message-side'
import { askAI } from '../lib/ai'
import { readQuestions } from '../lib/defaults'
import { findTheme } from '../lib/themes'

const messageBuilder = new MessageBuilder()

AppSideService({
  onInit() {
    messageBuilder.listen(() => {})
    messageBuilder.on('request', async (ctx) => {
      const { method, question, followup, pet } = messageBuilder.buf2Json(ctx.request.payload)
      const storage = settings.settingsStorage
      if (method === 'QUESTIONS') {
        ctx.response({ data: { questions: readQuestions(storage), theme: findTheme(storage.getItem('theme')).value } })
      } else if (method === 'ASK') {
        ctx.response({ data: await askAI({ storage, fetchFn: (o) => fetch(o), question, followup, pet }) })
      }
    })
  },
  onRun() {},
  onDestroy() {}
})
