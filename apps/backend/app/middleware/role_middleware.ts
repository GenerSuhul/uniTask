import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
export default class RoleMiddleware {
  async handle({ auth, response }: HttpContext, next: NextFn, roles: string[]) {
    if (!auth.user || !roles.includes(auth.user.role.slug)) {
      return response.forbidden({
        error: { code: 'FORBIDDEN', message: 'No tienes permiso para realizar esta acción.' },
      })
    }
    return next()
  }
}
