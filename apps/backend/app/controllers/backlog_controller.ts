import type { HttpContext } from '@adonisjs/core/http'
import Ticket from '#models/ticket'
import { backlogListValidator } from '#validators/sprints'

const SORTS: Record<string, string> = {
  created_at_desc: 'created_at desc',
  created_at_asc: 'created_at asc',
  priority_desc: 'priority desc',
  priority_asc: 'priority asc',
}

export default class BacklogController {
  /**
   * Backlog: tickets vivos sin sprint activo. Se distinguen los que nunca entraron
   * a un sprint de los que volvieron, porque la interfaz debe explicar el origen.
   */
  async index({ request }: HttpContext) {
    const {
      page = 1,
      search,
      origin,
      priority,
      category,
      assigneeId,
      sort = 'priority_desc',
    } = await request.validateUsing(backlogListValidator)

    const base = () => Ticket.query().whereNull('archived_at').whereNull('sprint_id')

    const query = base()
      .preload('creator')
      .preload('assignee')
      .preload('returnedFromSprint')
      .orderByRaw(SORTS[sort] ?? 'priority desc')
    if (search) {
      query.where((q) =>
        q.where('title', 'like', `%${search}%`).orWhere('description', 'like', `%${search}%`)
      )
    }
    if (origin === 'pendiente') query.whereNull('returned_from_sprint_id')
    if (origin === 'devuelto') query.whereNotNull('returned_from_sprint_id')
    if (priority) query.where('priority', priority)
    if (category) query.where('category', category)
    if (assigneeId) query.where('assignee_id', assigneeId)

    const result = await query.paginate(page, 15)
    const pending = await base().whereNull('returned_from_sprint_id').count('* as total')
    const returned = await base().whereNotNull('returned_from_sprint_id').count('* as total')

    const payload = result.serialize()
    return {
      ...payload,
      meta: {
        ...payload.meta,
        counts: {
          pendiente: Number(pending[0].$extras.total),
          devuelto: Number(returned[0].$extras.total),
        },
      },
    }
  }
}
