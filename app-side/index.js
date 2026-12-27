import { MessageBuilder } from '../shared/message-side'
import { askClaude } from '../lib/claude'
import { readQuestions } from '../lib/defaults'

const messageBuilder = new MessageBuilder()

AppSideService({
  onInit() {
    messageBuilder.listen(() => {})
    messageBuilder.on('request', async (ctx) => {
      const { method, question, followup } = messageBuilder.buf2Json(ctx.request.payload)
      const storage = settings.settingsStorage
      if (method === 'QUESTIONS') {
        ctx.response({ data: { questions: readQuestions(storage) } })
      } else if (method === 'ASK') {
        ctx.response({ data: await askClaude({ storage, fetchFn: (o) => fetch(o), question, followup }) })
      }
    })
  },
  onRun() {},
  onDestroy() {}
})
