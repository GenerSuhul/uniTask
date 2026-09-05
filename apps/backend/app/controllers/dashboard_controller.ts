import type { HttpContext } from '@adonisjs/core/http'
import Sprint from '#models/sprint'
import SprintMember from '#models/sprint_member'
import Ticket, { TICKET_STATUSES, TICKET_PRIORITIES } from '#models/ticket'
import { SPRINT_STATUSES } from '#models/sprint'
import SprintService from '#services/sprint_service'
import { dashboardValidator } from '#validators/sprints'

export default class DashboardController {
  private service = new SprintService()

  /**
   * Indicadores calculados en el servidor. La interfaz no deriva cifras por su
   * cuenta: si el numero no viene de aqui, no se muestra.
   */
  async index({ request, auth }: HttpContext) {
    const { sprintId } = await request.validateUsing(dashboardValidator)
    const actor = auth.user!

    let sprint: Sprint | null = null
    if (sprintId) {
      sprint = await this.service.findOrFail(sprintId)
      await this.service.assertCanView(sprint, actor)
    } else {
      // Sin parametro, el sprint en proceso del usuario. Un Product Owner sin
      // participacion propia ve el sprint en proceso mas reciente.
      const membership = await SprintMember.query()
        .where('user_id', actor.id)
        .whereNull('left_at')
        .preload('sprint')
        .orderBy('joined_at', 'desc')
        .first()
      sprint = membership?.sprint.status === 'en_proceso' ? membership.sprint : null
      if (!sprint && actor.role.slug === 'product_owner') {
        sprint = await Sprint.query()
          .where('status', 'en_proceso')
          .orderBy('started_at', 'desc')
          .first()
      }
    }

    const scoped = () => {
      const query = Ticket.query().whereNull('archived_at')
      return sprint ? query.where('sprint_id', sprint.id) : query.whereNull('sprint_id')
    }

    const ticketsByStatus: Record<string, number> = {}
    for (const status of TICKET_STATUSES) {
      const rows = await scoped().where('status', status).count('* as total')
      ticketsByStatus[status] = Number(rows[0].$extras.total)
    }

    const ticketsByPriority: Record<string, number> = {}
    for (const priority of TICKET_PRIORITIES) {
      const rows = await scoped().where('priority', priority).count('* as total')
      ticketsByPriority[priority] = Number(rows[0].$extras.total)
    }

    const backlogBase = () => Ticket.query().whereNull('archived_at').whereNull('sprint_id')
    const pending = await backlogBase().whereNull('returned_from_sprint_id').count('* as total')
    const returned = await backlogBase().whereNotNull('returned_from_sprint_id').count('* as total')

    const mine = await Ticket.query()
      .whereNull('archived_at')
      .where('assignee_id', actor.id)
      .count('* as total')
    const mineInProgress = await Ticket.query()
      .whereNull('archived_at')
      .where('assignee_id', actor.id)
      .where('status', 'en_proceso')
      .count('* as total')

    const sprintCounts: Record<string, number> = {}
    for (const status of SPRINT_STATUSES) {
      const query = Sprint.query().where('status', status)
      if (actor.role.slug !== 'product_owner') {
        query.whereHas('memberships', (q) => q.where('user_id', actor.id).whereNull('left_at'))
      }
      const rows = await query.count('* as total')
      sprintCounts[status] = Number(rows[0].$extras.total)
    }

    return {
      data: {
        activeSprint: sprint ? sprint.serialize() : null,
        ticketsByStatus,
        ticketsByPriority,
        backlog: {
          pendiente: Number(pending[0].$extras.total),
          devuelto: Number(returned[0].$extras.total),
        },
        myTickets: {
          assigned: Number(mine[0].$extras.total),
          enProceso: Number(mineInProgress[0].$extras.total),
        },
        sprints: sprintCounts,
      },
    }
  }
}
