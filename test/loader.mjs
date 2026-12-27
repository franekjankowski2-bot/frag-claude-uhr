// Zepp-Importe haben keine Dateiendung; Node braucht sie
import { registerHooks } from 'node:module'
registerHooks({
  resolve: (s, c, next) => next(/^\.\.?\//.test(s) && !/\.m?js$/.test(s) ? s + '.js' : s, c),
  load: (url, c, next) =>
    url.includes('/lib/') ? next(url, { ...c, format: 'module' }) : next(url, c)
})
