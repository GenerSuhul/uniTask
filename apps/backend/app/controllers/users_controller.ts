import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import Role from '#models/role'
import { userCreateValidator, userUpdateValidator, listValidator } from '#validators/auth'
export default class UsersController {
  async roles() {
    return { data: await Role.all() }
  }
  async index({ request }: HttpContext) {
    const { page = 1, search } = await request.validateUsing(listValidator)
    const query = User.query().preload('role').orderBy('id', 'desc')
    if (search)
      query.where((q) =>
        q.where('full_name', 'like', `%${search}%`).orWhere('email', 'like', `%${search}%`)
      )
    const users = await query.paginate(page, 10)
    return users.serialize()
  }
  async show({ params }: HttpContext) {
    const user = await User.findOrFail(params.id)
    await user.load('role')
    return { data: user.serialize() }
  }
  async store({ request, response }: HttpContext) {
    const input = await request.validateUsing(userCreateValidator)
    await Role.findOrFail(input.roleId)
    const user = await User.create({ ...input, active: true, authVersion: 1 })
    await user.load('role')
    return response.created({ data: user.serialize() })
  }
  async update({ params, request, auth, response }: HttpContext) {
    const input = await request.validateUsing(userUpdateValidator)
    const user = await User.findOrFail(params.id)
    await Role.findOrFail(input.roleId)
    if (user.id === auth.user!.id && (!input.active || input.roleId !== user.roleId))
      return response.conflict({
        error: { message: 'No puedes desactivar tu cuenta ni cambiar tu propio rol.' },
      })
    const revoke =
      user.roleId !== input.roleId || user.active !== input.active || user.email !== input.email
    await user.merge({ ...input, authVersion: user.authVersion + (revoke ? 1 : 0) }).save()
    await user.load('role')
    return { data: user.serialize() }
  }
  async destroy({ params, auth, response }: HttpContext) {
    const user = await User.findOrFail(params.id)
    if (user.id === auth.user!.id)
      return response.conflict({ error: { message: 'No puedes desactivar tu propia cuenta.' } })
    // Baja lógica: conserva futuras referencias de tickets e historial.
    await user.merge({ active: false, authVersion: user.authVersion + 1 }).save()
    return response.noContent()
  }
}
