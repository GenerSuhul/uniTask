import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import Ticket, { type TicketStatus } from '#models/ticket'
import TicketHistory from '#models/ticket_history'
import User from '#models/user'
import NotificationService from '#services/notification_service'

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
    comment?: string | null,
  ) {
    await TicketHistory.create(
      { ticketId, userId, field, oldValue, newValue, comment: comment ?? null },
      { client: trx },
    )
  }

  private async assertActiveUser(id: number) {
    const exists = await User.query().where('id', id).where('active', true).first()
    if (!exists) throw new Exception('El responsable seleccionado no existe.', { status: 422, code: 'INVALID_ASSIGNEE' })
  }

  async create(ticketId: number, input: { assigneeId: number | null }, actor: User) {
    if (input.assigneeId) await this.assertActiveUser(input.assigneeId)
    await db.transaction(async trx => {
      await this.record(trx, ticketId, actor.id, 'created', null, 'Ticket creado')
      if (input.assigneeId) await this.record(trx, ticketId, actor.id, 'assignee', null, String(input.assigneeId))
    })
    if (input.assigneeId) {
      await this.mailAssigned(ticketId, input.assigneeId, actor)
    }
  }

  async assign(ticket: Ticket, assigneeId: number | null, actor: User) {
    if (assigneeId) await this.assertActiveUser(assigneeId)
    if (ticket.assigneeId === assigneeId) return
    const previous = ticket.assigneeId ? String(ticket.assigneeId) : null
    const next = assigneeId ? String(assigneeId) : null
    await db.transaction(async trx => {
      const locked = await Ticket.query({ client: trx }).where('id', ticket.id).forUpdate().firstOrFail()
      locked.assigneeId = assigneeId
      await locked.save()
      await this.record(trx, ticket.id, actor.id, 'assignee', previous, next)
    })
    if (assigneeId) await this.mailAssigned(ticket.id, assigneeId, actor)
  }

  async changeStatus(ticket: Ticket, status: TicketStatus, actor: User, comment?: string | null) {
    if (ticket.status === status) return
    const allowed = TICKET_TRANSITIONS[ticket.status] ?? []
    if (!allowed.includes(status)) {
      throw new Exception(
        `No se permite pasar de "${STATUS_ES[ticket.status]}" a "${STATUS_ES[status]}".`,
        { status: 422, code: 'INVALID_STATE_TRANSITION' },
      )
    }
    const previous = ticket.status
    await db.transaction(async trx => {
      const locked = await Ticket.query({ client: trx }).where('id', ticket.id).forUpdate().firstOrFail()
      locked.status = status
      await locked.save()
      await this.record(trx, ticket.id, actor.id, 'status', previous, status, comment ?? null)
    })
    if (ticket.assigneeId) {
      const assignee = await User.query().where('id', ticket.assigneeId).where('active', true).first()
      if (assignee) {
        try {
          await this.mails.statusChanged(assignee.email, actor.fullName, { title: ticket.title, id: ticket.id }, previous, status, comment)
        } catch {
          // Best-effort: no debe romper el flujo si falla el SMTP.
        }
      }
    }
  }

  async notifyUpdate(ticket: Ticket, changes: string[], actor: User) {
    if (!changes.length || !ticket.assigneeId) return
    const assignee = await User.query().where('id', ticket.assigneeId).where('active', true).first()
    if (!assignee) return
    try {
      await this.mails.updated(assignee.email, actor.fullName, { title: ticket.title, id: ticket.id }, changes)
    } catch {
      // Best-effort.
    }
  }

  private async mailAssigned(ticketId: number, assigneeId: number, actor: User) {
    try {
      const assignee = await User.findOrFail(assigneeId)
      const ticket = await Ticket.findOrFail(ticketId)
      await this.mails.assigned(assignee.email, actor.fullName, { title: ticket.title, id: ticket.id })
    } catch {
      // Best-effort.
    }
  }
}
