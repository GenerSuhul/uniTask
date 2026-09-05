import type { HttpContext } from '@adonisjs/core/http'
import Sprint from '#models/sprint'
import SprintMember from '#models/sprint_member'
import Ticket from '#models/ticket'
import TicketSprint from '#models/ticket_sprint'
import User from '#models/user'
import SprintService from '#services/sprint_service'
import {
  sprintStoreValidator,
  sprintUpdateValidator,
  sprintStatusValidator,
  sprintMemberValidator,
  sprintMemberRoleValidator,
  sprintTicketsValidator,
  sprintListValidator,
  sprintTicketListValidator,
} from '#validators/sprints'
import { TICKET_STATUSES } from '#models/ticket'

const SORTS: Record<string, string> = {
  created_at_desc: 'created_at desc',
  created_at_asc: 'created_at asc',
  start_asc: 'planned_start_date asc',
  start_desc: 'planned_start_date desc',
  name_asc: 'name asc',
}

export default class SprintsController {
  private service = new SprintService()

  async index({ request, auth }: HttpContext) {
    const {
      page = 1,
      search,
      status,
      participantId,
      sort = 'created_at_desc',
    } = await request.validateUsing(sprintListValidator)
    const actor = auth.user!
    const query = Sprint.query()
      .preload('creator')
      .withCount('memberships', (q) => q.whereNull('left_at').as('members_count'))
      .withCount('participations', (q) => q.whereNull('left_at').as('tickets_count'))
      .orderByRaw(SORTS[sort] ?? 'created_at desc')

    // El Product Owner supervisa todo; el resto solo ve los sprints que integra.
    if (actor.role.slug !== 'product_owner') {
      query.whereHas('memberships', (q) => q.where('user_id', actor.id).whereNull('left_at'))
    }
    if (search) {
      query.where((q) =>
        q.where('name', 'like', `%${search}%`).orWhere('goal', 'like', `%${search}%`)
      )
    }
    if (status) query.where('status', status)
    if (participantId) {
      query.whereHas('memberships', (q) => q.where('user_id', participantId).whereNull('left_at'))
    }
    const result = await query.paginate(page, 15)
    return result.serialize()
  }

  async show({ params, auth }: HttpContext) {
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanView(sprint, auth.user!)
    await sprint.load('creator')
    await sprint.load('memberships', (q) => q.whereNull('left_at').preload('user'))
    return { data: sprint.serialize() }
  }

  async store({ request, auth, response }: HttpContext) {
    const input = await request.validateUsing(sprintStoreValidator)
    const sprint = await this.service.create(
      {
        name: input.name,
        goal: input.goal ?? null,
        plannedStartDate: input.plannedStartDate ?? null,
        plannedEndDate: input.plannedEndDate ?? null,
      },
      auth.user!
    )
    await sprint.load('creator')
    return response.created({ data: sprint.serialize() })
  }

  async update({ params, request, auth }: HttpContext) {
    const input = await request.validateUsing(sprintUpdateValidator)
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanManage(sprint, auth.user!)
    await this.service.update(sprint, {
      name: input.name,
      goal: input.goal ?? null,
      plannedStartDate: input.plannedStartDate ?? null,
      plannedEndDate: input.plannedEndDate ?? null,
    })
    await sprint.load('creator')
    return { data: sprint.serialize() }
  }

  async destroy({ params, auth, response }: HttpContext) {
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanManage(sprint, auth.user!)
    await this.service.destroy(sprint)
    return response.noContent()
  }

  async changeStatus({ params, request, auth }: HttpContext) {
    const { status } = await request.validateUsing(sprintStatusValidator)
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanManage(sprint, auth.user!)
    const result = await this.service.changeStatus(sprint, status, auth.user!)
    await sprint.load('creator')
    return {
      data: {
        sprint: result.sprint.serialize(),
        returnedTickets: result.returned.map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status,
        })),
        completedTicketsCount: result.completed,
      },
    }
  }

  async members({ params, request, auth }: HttpContext) {
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanView(sprint, auth.user!)
    const includePast = request.input('includePast') === 'true'
    const query = SprintMember.query()
      .where('sprint_id', sprint.id)
      .preload('user', (q) => q.preload('role'))
      .orderBy('joined_at', 'asc')
    if (!includePast) query.whereNull('left_at')
    const members = await query
    return { data: members.map((m) => m.serialize()) }
  }

  /**
   * Cuentas activas que todavía no participan en el sprint, para el selector de
   * participantes. Existe porque `/users` es exclusivo del Product Owner y un
   * Scrum Master también necesita componer su equipo del sprint.
   */
  async availableUsers({ params, auth }: HttpContext) {
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanManage(sprint, auth.user!)
    const active = await SprintMember.query()
      .where('sprint_id', sprint.id)
      .whereNull('left_at')
      .select('user_id')
    const query = User.query().where('active', true).preload('role').orderBy('full_name', 'asc')
    const taken = active.map((member) => member.userId)
    if (taken.length) query.whereNotIn('id', taken)
    const users = await query
    return { data: users.map((user) => user.serialize()) }
  }

  async addMember({ params, request, auth, response }: HttpContext) {
    const { userId, sprintRole } = await request.validateUsing(sprintMemberValidator)
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanManage(sprint, auth.user!)
    const member = await this.service.addMember(sprint, userId, sprintRole)
    await member.load('user', (q) => q.preload('role'))
    return response.created({ data: member.serialize() })
  }

  async updateMember({ params, request, auth }: HttpContext) {
    const { sprintRole } = await request.validateUsing(sprintMemberRoleValidator)
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanManage(sprint, auth.user!)
    const member = await this.service.updateMemberRole(sprint, Number(params.userId), sprintRole)
    await member.load('user', (q) => q.preload('role'))
    return { data: member.serialize() }
  }

  async removeMember({ params, auth, response }: HttpContext) {
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanManage(sprint, auth.user!)
    await this.service.removeMember(sprint, Number(params.userId))
    return response.noContent()
  }

  async tickets({ params, request, auth }: HttpContext) {
    const {
      page = 1,
      search,
      status,
      priority,
      assigneeId,
    } = await request.validateUsing(sprintTicketListValidator)
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanView(sprint, auth.user!)
    const query = Ticket.query()
      .where('sprint_id', sprint.id)
      .whereNull('archived_at')
      .preload('creator')
      .preload('assignee')
      .orderBy('created_at', 'desc')
    if (search) {
      query.where((q) =>
        q.where('title', 'like', `%${search}%`).orWhere('description', 'like', `%${search}%`)
      )
    }
    if (status) query.where('status', status)
    if (priority) query.where('priority', priority)
    if (assigneeId) query.where('assignee_id', assigneeId)
    const result = await query.paginate(page, 15)
    return result.serialize()
  }

  async attachTickets({ params, request, auth, response }: HttpContext) {
    const { ticketIds } = await request.validateUsing(sprintTicketsValidator)
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanManage(sprint, auth.user!)
    const created = await this.service.attachTickets(sprint, ticketIds, auth.user!)
    return response.created({ data: created.map((p) => p.serialize()) })
  }

  async detachTicket({ params, auth, response }: HttpContext) {
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanManage(sprint, auth.user!)
    await this.service.detachTicket(sprint, Number(params.ticketId), auth.user!)
    return response.noContent()
  }

  /**
   * Tablero del sprint. Es una vista de solo lectura: los cambios de estado siguen
   * pasando por la API de tickets, que valida transiciones y escribe historial.
   */
  async board({ params, auth }: HttpContext) {
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanView(sprint, auth.user!)
    const tickets = await Ticket.query()
      .where('sprint_id', sprint.id)
      .whereNull('archived_at')
      .preload('assignee')
      .orderBy('priority', 'desc')
      .orderBy('created_at', 'asc')
    // Las cuatro columnas se devuelven siempre, incluso vacias, para que la
    // interfaz no tenga que inventar el estado vacio.
    const columns = TICKET_STATUSES.map((status) => {
      const list = tickets.filter((t) => t.status === status)
      return { status, total: list.length, tickets: list.map((t) => t.serialize()) }
    })
    return { data: { sprint: sprint.serialize(), columns } }
  }

  /** Resumen previo al cierre: no cierra nada, solo anticipa el efecto. */
  async summary({ params, auth }: HttpContext) {
    const sprint = await this.service.findOrFail(params.id)
    await this.service.assertCanView(sprint, auth.user!)
    const tickets = await Ticket.query()
      .where('sprint_id', sprint.id)
      .whereNull('archived_at')
      .select('id', 'status', 'assignee_id')
    const byStatus = Object.fromEntries(
      TICKET_STATUSES.map((s) => [s, tickets.filter((t) => t.status === s).length])
    )
    const members = await SprintMember.query()
      .where('sprint_id', sprint.id)
      .whereNull('left_at')
      .preload('user', (q) => q.preload('role'))
    return {
      data: {
        sprint: sprint.serialize(),
        byStatus,
        members: members.map((m) => ({
          ...m.serialize(),
          assignedTickets: tickets.filter((t) => t.assigneeId === m.userId).length,
        })),
        wouldReturnToBacklog: tickets.filter((t) => t.status !== 'finalizado').length,
      },
    }
  }

  /** Participaciones historicas de un ticket: la evidencia de trazabilidad. */
  async ticketParticipations({ params }: HttpContext) {
    await Ticket.query().where('id', params.id).whereNull('archived_at').firstOrFail()
    const participations = await TicketSprint.query()
      .where('ticket_id', params.id)
      .preload('sprint')
      .orderBy('joined_at', 'asc')
    return { data: participations.map((p) => p.serialize()) }
  }
}
