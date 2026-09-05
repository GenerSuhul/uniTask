import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
export default class AuthMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    await ctx.auth.authenticateUsing(['web'])
    const user = ctx.auth.user!
    if (!user.active || ctx.session.get('authVersion') !== user.authVersion) {
      await ctx.auth.use('web').logout()
      return ctx.response.unauthorized({
        error: { code: 'SESSION_EXPIRED', message: 'Tu sesión expiró. Vuelve a ingresar.' },
      })
    }
    await user.load('role')
    return next()
  }
}
