import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import PasswordService from '#services/password_service'
import {
  loginValidator,
  forgotValidator,
  resetValidator,
  changeValidator,
  profileValidator,
} from '#validators/auth'
export default class AuthController {
  async login({ request, auth, session, response }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)
    const user = await User.verifyCredentials(email, password)
    if (!user.active)
      return response.unauthorized({
        error: { message: 'Credenciales incorrectas o cuenta no disponible.' },
      })
    await auth.use('web').login(user)
    session.put('authVersion', user.authVersion)
    await user.load('role')
    return { data: user.serialize() }
  }
  async me({ auth }: HttpContext) {
    return { data: auth.user!.serialize() }
  }
  async logout({ auth }: HttpContext) {
    await auth.use('web').logout()
    return { message: 'Sesión cerrada.' }
  }
  async profile({ auth, request }: HttpContext) {
    const data = await request.validateUsing(profileValidator)
    await auth.user!.merge(data).save()
    return { data: auth.user!.serialize() }
  }
  async forgot({ request, logger }: HttpContext) {
    const { email } = await request.validateUsing(forgotValidator)
    try {
      await new PasswordService().request(email)
    } catch {
      logger.error('No se pudo entregar un correo de recuperación. Revisar SMTP.')
    }
    return {
      message: 'Si existe una cuenta activa con ese correo, recibirás un enlace de recuperación.',
    }
  }
  async reset({ request }: HttpContext) {
    const { token, password } = await request.validateUsing(resetValidator)
    await new PasswordService().reset(token, password)
    return { message: 'Contraseña actualizada. Inicia sesión nuevamente.' }
  }
  async change({ request, auth }: HttpContext) {
    const { currentPassword, password } = await request.validateUsing(changeValidator)
    await new PasswordService().change(auth.user!, currentPassword, password)
    await auth.use('web').logout()
    return { message: 'Contraseña actualizada. Todas tus sesiones anteriores quedan revocadas.' }
  }
}
