import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import Team from '#models/team'
import TeamMember from '#models/team_member'
import User from '#models/user'
import { teamMemberValidator, teamValidator } from '#validators/teams'

export default class TeamsController {
  async index() {
    const teams = await Team.query()
      .preload('creator')
      .preload('memberships', (query) => query.preload('user', (user) => user.preload('role')))
      .orderBy('id', 'asc')
    return { data: teams.map((team) => team.serialize()) }
  }

  async store({ request, auth, response }: HttpContext) {
    const input = await request.validateUsing(teamValidator)
    if (await Team.first()) {
      throw new Exception('El espacio ya tiene un equipo Scrum configurado.', {
        status: 409,
        code: 'TEAM_ALREADY_EXISTS',
      })
    }
    const team = await db.transaction(async (trx) => {
      const created = await Team.create(
        { name: input.name, goal: input.goal ?? null, createdBy: auth.user!.id },
        { client: trx }
      )
      await TeamMember.create({ teamId: created.id, userId: auth.user!.id }, { client: trx })
      return created
    })
    await team.load('creator')
    await team.load('memberships', (query) => query.preload('user', (user) => user.preload('role')))
    return response.created({ data: team.serialize() })
  }

  async update({ params, request }: HttpContext) {
    const input = await request.validateUsing(teamValidator)
    const team = await Team.findOrFail(params.id)
    await team.merge({ name: input.name, goal: input.goal ?? null }).save()
    await team.load('creator')
    await team.load('memberships', (query) => query.preload('user', (user) => user.preload('role')))
    return { data: team.serialize() }
  }

  async availableUsers({ params }: HttpContext) {
    await Team.findOrFail(params.id)
    const memberIds = db.from('team_members').where('team_id', params.id).select('user_id')
    const users = await User.query()
      .where('active', true)
      .whereNotIn('id', memberIds)
      .preload('role')
      .orderBy('full_name', 'asc')
    return { data: users.map((user) => user.serialize()) }
  }

  async addMember({ params, request, response }: HttpContext) {
    const { userId } = await request.validateUsing(teamMemberValidator)
    const team = await Team.findOrFail(params.id)
    const user = await User.findOrFail(userId)
    if (!user.active) {
      throw new Exception('Solo puedes agregar cuentas activas.', {
        status: 422,
        code: 'INACTIVE_TEAM_MEMBER',
      })
    }
    const membership = await TeamMember.firstOrCreate({ teamId: team.id, userId: user.id })
    await membership.load('user', (query) => query.preload('role'))
    return response.created({ data: membership.serialize() })
  }

  async removeMember({ params, auth, response }: HttpContext) {
    const membership = await TeamMember.query()
      .where('team_id', params.id)
      .where('user_id', params.userId)
      .preload('user', (query) => query.preload('role'))
      .firstOrFail()
    if (membership.userId === auth.user!.id) {
      throw new Exception('No puedes retirarte del equipo mientras lo administras.', {
        status: 409,
        code: 'TEAM_OWNER_REQUIRED',
      })
    }
    await membership.delete()
    return response.noContent()
  }
}
