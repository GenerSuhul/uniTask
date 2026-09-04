import type { HttpContext } from '@adonisjs/core/http'
import Ticket from '#models/ticket'
import TicketHistory from '#models/ticket_history'
import User from '#models/user'
import Team from '#models/team'
import TicketService from '#services/ticket_service'
import {
  ticketStoreValidator,
  ticketUpdateValidator,
  ticketStatusValidator,
  ticketAssigneeValidator,
  ticketListValidator,
} from '#validators/tickets'

const SORTS: Record<string, string> = {
  created_at_desc: 'created_at desc',
  created_at_asc: 'created_at asc',
  priority_desc: 'priority desc',
  priority_asc: 'priority asc',
  title_asc: 'title asc',
}

export default class TicketsController {
  private service = new TicketService()

  async assignableUsers() {
    const query = User.query()
      .where('active', true)
      .whereHas('role', (roleQuery) => roleQuery.where('slug', 'developer'))
      .preload('role')
      .orderBy('full_name', 'asc')
    const team = await Team.first()
    if (team) {
      query.whereHas('teamMemberships', (membership) => membership.where('team_id', team.id))
    }
    const users = await query
    return { data: users.map((u) => u.serialize()) }
  }

  async index({ request }: HttpContext) {
    const {
      page = 1,
      search,
      status,
      priority,
      category,
      assigneeId,
      sort = 'created_at_desc',
    } = await request.validateUsing(ticketListValidator)
    const query = Ticket.query()
      .whereNull('archived_at')
      .preload('creator')
      .preload('assignee')
      .preload('comments', (q) => q.preload('user'))
      .orderByRaw(SORTS[sort] ?? 'created_at desc')
    if (search) {
      query.where((q) =>
        q.where('title', 'like', `%${search}%`).orWhere('description', 'like', `%${search}%`)
      )
    }
    if (status) query.where('status', status)
    if (priority) query.where('priority', priority)
    if (category) query.where('category', category)
    if (assigneeId) query.where('assignee_id', assigneeId)
    const result = await query.paginate(page, 15)
    return result.serialize()
  }

  async show({ params }: HttpContext) {
    const ticket = await Ticket.query()
      .where('id', params.id)
      .whereNull('archived_at')
      .preload('creator')
      .preload('assignee')
      .preload('comments', (q) => q.preload('user').orderBy('created_at', 'asc'))
      .preload('histories', (q) => q.preload('user').orderBy('created_at', 'asc'))
      .firstOrFail()
    return { data: ticket.serialize() }
  }

  async history({ params }: HttpContext) {
    await Ticket.query().where('id', params.id).whereNull('archived_at').firstOrFail()
    const histories = await TicketHistory.query()
      .where('ticket_id', params.id)
      .preload('user')
      .orderBy('created_at', 'asc')
    return { data: histories.map((h) => h.serialize()) }
  }

  async store({ request, auth, response }: HttpContext) {
    const input = await request.validateUsing(ticketStoreValidator)
    const actor = auth.user!
    if (input.assigneeId) {
      const role = auth.user!.role.slug
      if (role !== 'product_owner' && role !== 'scrum_master') {
        return response.forbidden({
          error: {
            code: 'FORBIDDEN',
            message: 'Solo Product Owner o Scrum Master pueden asignar un responsable.',
          },
        })
      }
    }
    const ticket = await this.service.create(
      {
        title: input.title,
        description: input.description ?? null,
        category: input.category,
        priority: input.priority,
        assigneeId: input.assigneeId ?? null,
      },
      actor
    )
    await ticket.load('creator')
    await ticket.load('assignee')
    return response.created({ data: ticket.serialize() })
  }

  async update({ params, request, auth, response }: HttpContext) {
    const input = await request.validateUsing(ticketUpdateValidator)
    const actor = auth.user!
    const ticket = await Ticket.query()
      .where('id', params.id)
      .whereNull('archived_at')
      .firstOrFail()
    this.service.assertCanContribute(ticket, actor)
    const patch: Partial<{
      title: string
      description: string | null
      category: 'tarea' | 'mejora' | 'error'
      priority: 'baja' | 'media' | 'alta'
    }> = {}
    if (input.title !== undefined && input.title !== ticket.title) {
      patch.title = input.title
    }
    if (input.description !== undefined && input.description !== ticket.description) {
      patch.description = input.description
    }
    if (input.category !== undefined && input.category !== ticket.category) {
      patch.category = input.category
    }
    if (input.priority !== undefined && input.priority !== ticket.priority) {
      patch.priority = input.priority
    }
    if (input.assigneeId !== undefined && input.assigneeId !== ticket.assigneeId) {
      const role = auth.user!.role.slug
      if (role !== 'product_owner' && role !== 'scrum_master') {
        return response.forbidden({
          error: {
            code: 'FORBIDDEN',
            message: 'Solo Product Owner o Scrum Master pueden cambiar el responsable.',
          },
        })
      }
    }
    await this.service.update(ticket, patch, input.assigneeId, actor)
    await ticket.load('creator')
    await ticket.load('assignee')
    return { data: ticket.serialize() }
  }

  async changeStatus({ params, request, auth }: HttpContext) {
    const { status, comment } = await request.validateUsing(ticketStatusValidator)
    const actor = auth.user!
    const ticket = await Ticket.query()
      .where('id', params.id)
      .whereNull('archived_at')
      .firstOrFail()
    this.service.assertCanContribute(ticket, actor)
    await this.service.changeStatus(ticket, status, actor, comment)
    await ticket.refresh()
    await ticket.load('creator')
    await ticket.load('assignee')
    return { data: ticket.serialize() }
  }

  async assign({ params, request, auth }: HttpContext) {
    const { assigneeId } = await request.validateUsing(ticketAssigneeValidator)
    const actor = auth.user!
    const ticket = await Ticket.query()
      .where('id', params.id)
      .whereNull('archived_at')
      .firstOrFail()
    await this.service.assign(ticket, assigneeId, actor)
    await ticket.refresh()
    await ticket.load('creator')
    await ticket.load('assignee')
    return { data: ticket.serialize() }
  }

  async destroy({ params, auth, response }: HttpContext) {
    const ticket = await Ticket.query()
      .where('id', params.id)
      .whereNull('archived_at')
      .firstOrFail()
    await this.service.archive(ticket, auth.user!)
    return response.noContent()
  }
}
