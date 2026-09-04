import type { HttpContext } from '@adonisjs/core/http'
import Ticket from '#models/ticket'
import TicketComment from '#models/ticket_comment'
import TicketHistory from '#models/ticket_history'
import User from '#models/user'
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
    const users = await User.query().where('active', true).preload('role').orderBy('full_name', 'asc')
    return { data: users.map(u => u.serialize()) }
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
      .preload('creator')
      .preload('assignee')
      .preload('comments', q => q.preload('user'))
      .orderByRaw(SORTS[sort] ?? 'created_at desc')
    if (search) {
      query.where(q => q.where('title', 'like', `%${search}%`).orWhere('description', 'like', `%${search}%`))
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
      .preload('creator')
      .preload('assignee')
      .preload('comments', q => q.preload('user').orderBy('created_at', 'asc'))
      .preload('histories', q => q.preload('user').orderBy('created_at', 'asc'))
      .firstOrFail()
    return { data: ticket.serialize() }
  }

  async history({ params }: HttpContext) {
    await Ticket.findOrFail(params.id)
    const histories = await TicketHistory.query()
      .where('ticket_id', params.id)
      .preload('user')
      .orderBy('created_at', 'asc')
    return { data: histories.map(h => h.serialize()) }
  }

  async store({ request, auth, response }: HttpContext) {
    const input = await request.validateUsing(ticketStoreValidator)
    const actor = auth.user!
    if (input.assigneeId) {
      const role = auth.user!.role.slug
      if (role !== 'product_owner' && role !== 'scrum_master') {
        return response.forbidden({ error: { code: 'FORBIDDEN', message: 'Solo Product Owner o Scrum Master pueden asignar un responsable.' } })
      }
    }
    const ticket = await Ticket.create({
      title: input.title,
      description: input.description ?? null,
      category: input.category,
      priority: input.priority,
      status: 'por_hacer',
      creatorId: actor.id,
      assigneeId: input.assigneeId ?? null,
    })
    await this.service.create(ticket.id, { assigneeId: input.assigneeId ?? null }, actor)
    await ticket.load('creator')
    await ticket.load('assignee')
    return response.created({ data: ticket.serialize() })
  }

  async update({ params, request, auth, response }: HttpContext) {
    const input = await request.validateUsing(ticketUpdateValidator)
    const actor = auth.user!
    const ticket = await Ticket.findOrFail(params.id)
    const changes: string[] = []
    const patch: Partial<{
      title: string
      description: string | null
      category: 'tarea' | 'mejora' | 'error'
      priority: 'baja' | 'media' | 'alta'
    }> = {}
    if (input.title !== undefined && input.title !== ticket.title) {
      patch.title = input.title
      changes.push('Título')
    }
    if (input.description !== undefined && input.description !== ticket.description) {
      patch.description = input.description
      changes.push('Descripción')
    }
    if (input.category !== undefined && input.category !== ticket.category) {
      patch.category = input.category
      changes.push('Categoría')
    }
    if (input.priority !== undefined && input.priority !== ticket.priority) {
      patch.priority = input.priority
      changes.push('Prioridad')
    }
    if (input.assigneeId !== undefined && input.assigneeId !== ticket.assigneeId) {
      const role = auth.user!.role.slug
      if (role !== 'product_owner' && role !== 'scrum_master') {
        return response.forbidden({ error: { code: 'FORBIDDEN', message: 'Solo Product Owner o Scrum Master pueden cambiar el responsable.' } })
      }
      await this.service.assign(ticket, input.assigneeId, actor)
    }
    if (Object.keys(patch).length) {
      await ticket.merge(patch).save()
    }
    await this.service.notifyUpdate(ticket, changes, actor)
    await ticket.load('creator')
    await ticket.load('assignee')
    return { data: ticket.serialize() }
  }

  async changeStatus({ params, request, auth }: HttpContext) {
    const { status, comment } = await request.validateUsing(ticketStatusValidator)
    const actor = auth.user!
    const ticket = await Ticket.findOrFail(params.id)
    await this.service.changeStatus(ticket, status, actor, comment)
    await ticket.refresh()
    await ticket.load('creator')
    await ticket.load('assignee')
    return { data: ticket.serialize() }
  }

  async assign({ params, request, auth }: HttpContext) {
    const { assigneeId } = await request.validateUsing(ticketAssigneeValidator)
    const actor = auth.user!
    const ticket = await Ticket.findOrFail(params.id)
    await this.service.assign(ticket, assigneeId, actor)
    await ticket.refresh()
    await ticket.load('creator')
    await ticket.load('assignee')
    return { data: ticket.serialize() }
  }

  async destroy({ params, response }: HttpContext) {
    const ticket = await Ticket.findOrFail(params.id)
    const comments = await TicketComment.query().where('ticket_id', ticket.id).count('*')
    const histories = await TicketHistory.query().where('ticket_id', ticket.id).count('*')
    if (Number(comments[0].$extras.count) > 0 || Number(histories[0].$extras.count) > 0) {
      return response.conflict({
        error: {
          code: 'TRACEABILITY_LOCKED',
          message: 'Este ticket ya tiene comentarios o historial. Para conservar la trazabilidad no se puede eliminar; puedes rechazarlo o finalizarlo.',
        },
      })
    }
    await ticket.delete()
    return response.noContent()
  }
}
