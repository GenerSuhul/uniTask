import type { HttpContext } from '@adonisjs/core/http'
import Ticket from '#models/ticket'
import TicketComment from '#models/ticket_comment'
import TicketHistory from '#models/ticket_history'
import { commentStoreValidator } from '#validators/tickets'
import TicketService from '#services/ticket_service'
import db from '@adonisjs/lucid/services/db'

export default class TicketCommentsController {
  async index({ params }: HttpContext) {
    await Ticket.query().where('id', params.id).whereNull('archived_at').firstOrFail()
    const comments = await TicketComment.query()
      .where('ticket_id', params.id)
      .preload('user')
      .orderBy('created_at', 'asc')
    return { data: comments.map((c) => c.serialize()) }
  }

  async store({ params, request, auth, response }: HttpContext) {
    const { content } = await request.validateUsing(commentStoreValidator)
    const ticket = await Ticket.query()
      .where('id', params.id)
      .whereNull('archived_at')
      .firstOrFail()
    new TicketService().assertCanContribute(ticket, auth.user!)
    let comment!: TicketComment
    await db.transaction(async (trx) => {
      comment = await TicketComment.create(
        {
          ticketId: ticket.id,
          userId: auth.user!.id,
          content,
        },
        { client: trx }
      )
      await TicketHistory.create(
        {
          ticketId: ticket.id,
          userId: auth.user!.id,
          field: 'comment',
          oldValue: null,
          newValue: null,
          comment: content,
        },
        { client: trx }
      )
    })
    await comment.load('user')
    return response.created({ data: comment.serialize() })
  }
}
