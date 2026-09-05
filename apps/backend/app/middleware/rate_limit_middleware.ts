import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
const windows = new Map<string, { count: number; until: number }>()
export default class RateLimitMiddleware {
  async handle({ request, response }: HttpContext, next: NextFn) {
    const now = Date.now()
    for (const [k, v] of windows) if (v.until < now) windows.delete(k)
    const key = request.ip() + ':' + request.url()
    const window = windows.get(key) ?? { count: 0, until: now + 60_000 }
    if (++window.count > 10) {
      response.header('Retry-After', Math.ceil((window.until - now) / 1000).toString())
      return response.tooManyRequests({
        error: {
          code: 'RATE_LIMITED',
          message: 'Demasiados intentos. Intenta de nuevo en un minuto.',
        },
      })
    }
    windows.set(key, window)
    return next()
  }
}
