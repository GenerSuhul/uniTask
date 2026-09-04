import type { HttpContext } from '@adonisjs/core/http'
import Ticket from '#models/ticket'
import TicketComment from '#models/ticket_comment'
import TicketHistory from '#models/ticket_history'
import { commentStoreValidator } from '#validators/tickets'

export default class TicketCommentsController {
  async index({ params }: HttpContext) {
    await Ticket.findOrFail(params.id)
    const comments = await TicketComment.query()
      .where('ticket_id', params.id)
      .preload('user')
      .orderBy('created_at', 'asc')
    return { data: comments.map(c => c.serialize()) }
  }

  async store({ params, request, auth, response }: HttpContext) {
    const { content } = await request.validateUsing(commentStoreValidator)
    const ticket = await Ticket.findOrFail(params.id)
    const comment = await TicketComment.create({
      ticketId: ticket.id,
      userId: auth.user!.id,
      content,
    })
    await comment.load('user')
    await TicketHistory.create({ ticketId: ticket.id, userId: auth.user!.id, field: 'comment', oldValue: null, newValue: null, comment: content })
    return response.created({ data: comment.serialize() })
  }
}
