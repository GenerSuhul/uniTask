import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import Ticket, { type TicketStatus } from '#models/ticket'
import TicketHistory from '#models/ticket_history'
import User from '#models/user'
import NotificationService from '#services/notification_service'
import Team from '#models/team'
import { DateTime } from 'luxon'

export const TICKET_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  por_hacer: ['en_proceso', 'rechazado'],
  en_proceso: ['finalizado', 'rechazado', 'por_hacer'],
  rechazado: ['por_hacer', 'en_proceso'],
  finalizado: ['por_hacer'],
}

export const FIELD_ES: Record<string, string> = {
  status: 'Estado',
  priority: 'Prioridad',
  category: 'Categoría',
  title: 'Título',
  description: 'Descripción',
  assignee: 'Responsable',
}
export const CATEGORY_ES: Record<string, string> = {
  tarea: 'Tarea',
  mejora: 'Mejora',
  error: 'Error',
}
export const PRIORITY_ES: Record<string, string> = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
}
export const STATUS_ES: Record<string, string> = {
  por_hacer: 'Por hacer',
  en_proceso: 'En proceso',
  rechazado: 'Rechazado',
  finalizado: 'Finalizado',
}

export default class TicketService {
  private mails = new NotificationService()

  private async record(
    trx: TransactionClientContract,
    ticketId: number,
    userId: number,
    field: string,
    oldValue: string | null,
    newValue: string | null,
    comment?: string | null
  ) {
    const history = await TicketHistory.create(
      { ticketId, userId, field, oldValue, newValue, comment: comment ?? null },
      { client: trx }
    )
    return history.id
  }

  private async assertActiveUser(id: number) {
    const query = User.query()
      .where('id', id)
      .where('active', true)
      .whereHas('role', (roleQuery) => roleQuery.where('slug', 'developer'))
    const team = await Team.first()
    if (team) {
      query.whereHas('teamMemberships', (membership) => membership.where('team_id', team.id))
    }
    const exists = await query.first()
    if (!exists)
      throw new Exception('El responsable seleccionado no existe.', {
        status: 422,
        code: 'INVALID_ASSIGNEE',
      })
  }

  assertCanContribute(ticket: Ticket, actor: User) {
    if (['product_owner', 'scrum_master'].includes(actor.role.slug)) return
    if (ticket.creatorId === actor.id || ticket.assigneeId === actor.id) return
    throw new Exception('No puedes modificar un ticket ajeno.', {
      status: 403,
      code: 'TICKET_FORBIDDEN',
    })
  }

  async create(
    input: {
      title: string
      description: string | null
      category: 'tarea' | 'mejora' | 'error'
      priority: 'baja' | 'media' | 'alta'
      assigneeId: number | null
    },
    actor: User
  ) {
    if (input.assigneeId) await this.assertActiveUser(input.assigneeId)
    let ticket!: Ticket
    let assignmentEventId: number | null = null
    await db.transaction(async (trx) => {
      ticket = await Ticket.create(
        { ...input, status: 'por_hacer', creatorId: actor.id, sprintId: null },
        { client: trx }
      )
      await this.record(trx, ticket.id, actor.id, 'created', null, 'Ticket creado')
      if (input.assigneeId) {
        assignmentEventId = await this.record(
          trx,
          ticket.id,
          actor.id,
          'assignee',
          null,
          String(input.assigneeId)
        )
      }
    })
    if (input.assigneeId) {
      await this.mailAssigned(ticket.id, input.assigneeId, actor, assignmentEventId!)
    }
    return ticket
  }

  async assign(ticket: Ticket, assigneeId: number | null, actor: User) {
    if (assigneeId) await this.assertActiveUser(assigneeId)
    let assignmentEventId: number | null = null
    await db.transaction(async (trx) => {
      const locked = await Ticket.query({ client: trx })
        .where('id', ticket.id)
        .whereNull('archived_at')
        .forUpdate()
        .firstOrFail()
      if (locked.assigneeId === assigneeId) return
      const previous = locked.assigneeId ? String(locked.assigneeId) : null
      const next = assigneeId ? String(assigneeId) : null
      locked.assigneeId = assigneeId
      await locked.save()
      assignmentEventId = await this.record(trx, ticket.id, actor.id, 'assignee', previous, next)
    })
    if (assigneeId && assignmentEventId) {
      await this.mailAssigned(ticket.id, assigneeId, actor, assignmentEventId)
    }
  }

  async changeStatus(ticket: Ticket, status: TicketStatus, actor: User, comment?: string | null) {
    let previous!: TicketStatus
    let statusEventId: number | null = null
    await db.transaction(async (trx) => {
      const locked = await Ticket.query({ client: trx })
        .where('id', ticket.id)
        .whereNull('archived_at')
        .forUpdate()
        .firstOrFail()
      if (locked.status === status) return
      const allowed = TICKET_TRANSITIONS[locked.status] ?? []
      if (!allowed.includes(status)) {
        throw new Exception(
          `No se permite pasar de "${STATUS_ES[locked.status]}" a "${STATUS_ES[status]}".`,
          { status: 422, code: 'INVALID_STATE_TRANSITION' }
        )
      }
      previous = locked.status
      locked.status = status
      await locked.save()
      statusEventId = await this.record(
        trx,
        ticket.id,
        actor.id,
        'status',
        previous,
        status,
        comment ?? null
      )
    })
    if (previous && ticket.assigneeId) {
      const assignee = await User.query()
        .where('id', ticket.assigneeId)
        .where('active', true)
        .first()
      if (assignee) {
        try {
          await this.mails.statusChanged(
            assignee,
            actor.fullName,
            { title: ticket.title, id: ticket.id },
            previous,
            status,
            comment,
            statusEventId!
          )
        } catch {
          // Best-effort: no debe romper el flujo si falla el SMTP.
        }
      }
    }
  }

  async update(
    ticket: Ticket,
    patch: Partial<Pick<Ticket, 'title' | 'description' | 'category' | 'priority'>>,
    assigneeId: number | null | undefined,
    actor: User
  ) {
    if (assigneeId !== undefined && assigneeId !== null) await this.assertActiveUser(assigneeId)
    const labels: string[] = []
    let assignmentChanged = false
    let assignmentEventId: number | null = null
    let updateEventId: number | null = null
    await db.transaction(async (trx) => {
      const locked = await Ticket.query({ client: trx })
        .where('id', ticket.id)
        .whereNull('archived_at')
        .forUpdate()
        .firstOrFail()
      for (const [field, next] of Object.entries(patch)) {
        const previous = locked[field as keyof Ticket] as string | null
        if (previous === next) continue
        updateEventId = await this.record(
          trx,
          ticket.id,
          actor.id,
          field,
          previous,
          next as string | null
        )
        labels.push(FIELD_ES[field] ?? field)
      }
      if (assigneeId !== undefined && locked.assigneeId !== assigneeId) {
        assignmentEventId = await this.record(
          trx,
          ticket.id,
          actor.id,
          'assignee',
          locked.assigneeId ? String(locked.assigneeId) : null,
          assigneeId ? String(assigneeId) : null
        )
        locked.assigneeId = assigneeId
        assignmentChanged = true
      }
      if (labels.length || assignmentChanged) await locked.merge(patch).save()
    })
    await ticket.refresh()
    if (assignmentChanged && assigneeId && assignmentEventId) {
      await this.mailAssigned(ticket.id, assigneeId, actor, assignmentEventId)
    }
    if (updateEventId) await this.notifyUpdate(ticket, labels, actor, updateEventId)
    return labels
  }

  async archive(ticket: Ticket, actor: User) {
    await db.transaction(async (trx) => {
      const locked = await Ticket.query({ client: trx })
        .where('id', ticket.id)
        .whereNull('archived_at')
        .forUpdate()
        .firstOrFail()
      locked.archivedAt = DateTime.utc()
      await locked.save()
      await this.record(trx, locked.id, actor.id, 'archived', null, 'archived')
    })
  }

  async notifyUpdate(ticket: Ticket, changes: string[], actor: User, eventId: number) {
    if (!changes.length || !ticket.assigneeId) return
    const assignee = await User.query().where('id', ticket.assigneeId).where('active', true).first()
    if (!assignee) return
    try {
      await this.mails.updated(
        assignee,
        actor.fullName,
        { title: ticket.title, id: ticket.id },
        changes,
        eventId
      )
    } catch {
      // Best-effort.
    }
  }

  private async mailAssigned(ticketId: number, assigneeId: number, actor: User, eventId: number) {
    try {
      const assignee = await User.findOrFail(assigneeId)
      const ticket = await Ticket.findOrFail(ticketId)
      await this.mails.assigned(
        assignee,
        actor.fullName,
        { title: ticket.title, id: ticket.id },
        eventId
      )
    } catch {
      // Best-effort.
    }
  }
}
