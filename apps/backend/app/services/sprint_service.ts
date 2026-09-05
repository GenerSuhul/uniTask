import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'
import Sprint, { type SprintStatus } from '#models/sprint'
import SprintMember, { type SprintRole } from '#models/sprint_member'
import TicketSprint from '#models/ticket_sprint'
import Ticket from '#models/ticket'
import TicketHistory from '#models/ticket_history'
import User from '#models/user'
import NotificationService from '#services/notification_service'

export const SPRINT_TRANSITIONS: Record<SprintStatus, SprintStatus[]> = {
  creado: ['en_proceso'],
  en_proceso: ['finalizado'],
  finalizado: [],
}

export const SPRINT_STATUS_ES: Record<SprintStatus, string> = {
  creado: 'Creado',
  en_proceso: 'En proceso',
  finalizado: 'Finalizado',
}

export const SPRINT_ROLE_ES: Record<SprintRole, string> = {
  product_owner: 'Product Owner',
  scrum_master: 'Scrum Master',
  developer: 'Desarrollador',
}

export type SprintInput = {
  name: string
  goal: string | null
  plannedStartDate: DateTime | null
  plannedEndDate: DateTime | null
}

function fail(message: string, status: number, code: string): never {
  throw new Exception(message, { status, code })
}

export default class SprintService {
  private mails = new NotificationService()

  /**
   * Deja constancia del movimiento en el historial del ticket. El historial es la
   * evidencia de trazabilidad de UT-22, asi que todo cambio de sprint pasa por aqui.
   */
  private record(
    trx: TransactionClientContract,
    ticketId: number,
    userId: number,
    field: string,
    oldValue: string | null,
    newValue: string | null,
    comment?: string | null
  ) {
    return TicketHistory.create(
      { ticketId, userId, field, oldValue, newValue, comment: comment ?? null },
      { client: trx }
    )
  }

  /** Participacion vigente del usuario en el sprint, o null si no participa. */
  async membershipOf(sprintId: number, userId: number) {
    return SprintMember.query()
      .where('sprint_id', sprintId)
      .where('user_id', userId)
      .whereNull('left_at')
      .first()
  }

  /**
   * El Product Owner global supervisa todos los sprints; el resto solo ve aquellos
   * en los que participa. Un sprint invisible responde 404 y no 403: saber que
   * existe ya es informacion.
   */
  async assertCanView(sprint: Sprint, actor: User) {
    if (actor.role.slug === 'product_owner') return
    const membership = await this.membershipOf(sprint.id, actor.id)
    if (!membership) fail('No encontramos el sprint solicitado.', 404, 'SPRINT_NOT_FOUND')
  }

  /**
   * Conducir un sprint exige ser Product Owner global o Scrum Master dentro de ese
   * sprint. El rol dentro del sprint manda sobre el rol global: ser Scrum Master en
   * la organizacion no da poder sobre un sprint ajeno.
   */
  async assertCanManage(sprint: Sprint, actor: User) {
    if (actor.role.slug === 'product_owner') return
    const membership = await this.membershipOf(sprint.id, actor.id)
    if (!membership) fail('No encontramos el sprint solicitado.', 404, 'SPRINT_NOT_FOUND')
    if (membership.sprintRole !== 'scrum_master') {
      fail('Solo el Scrum Master del sprint puede realizar esta acción.', 403, 'FORBIDDEN')
    }
  }

  private assertOpen(sprint: Sprint) {
    if (sprint.status === 'finalizado') {
      fail('El sprint ya está finalizado y no admite cambios.', 409, 'SPRINT_CLOSED')
    }
  }

  async findOrFail(id: number) {
    const sprint = await Sprint.find(id)
    if (!sprint) fail('No encontramos el sprint solicitado.', 404, 'SPRINT_NOT_FOUND')
    return sprint
  }

  /** Un sprint que termina antes de empezar no es un sprint. */
  private assertDateOrder(start: DateTime | null, end: DateTime | null) {
    if (start && end && end < start) {
      fail('La fecha de fin no puede ser anterior a la de inicio.', 422, 'INVALID_DATE_RANGE')
    }
  }

  async create(input: SprintInput, actor: User) {
    this.assertDateOrder(input.plannedStartDate, input.plannedEndDate)
    let sprint!: Sprint
    await db.transaction(async (trx) => {
      sprint = await Sprint.create(
        {
          name: input.name,
          goal: input.goal,
          status: 'creado',
          plannedStartDate: input.plannedStartDate,
          plannedEndDate: input.plannedEndDate,
          // Explicitos para que la respuesta del alta traiga los mismos campos
          // que una lectura posterior y el cliente no vea una forma distinta.
          startedAt: null,
          closedAt: null,
          createdBy: actor.id,
        },
        { client: trx }
      )
      // Quien crea el sprint queda dentro con su rol global: un sprint sin
      // responsable no se puede conducir.
      await SprintMember.create(
        {
          sprintId: sprint.id,
          userId: actor.id,
          sprintRole: actor.role.slug,
          joinedAt: DateTime.utc(),
        },
        { client: trx }
      )
    })
    return sprint
  }

  async update(sprint: Sprint, input: SprintInput) {
    this.assertOpen(sprint)
    this.assertDateOrder(input.plannedStartDate, input.plannedEndDate)
    sprint.name = input.name
    sprint.goal = input.goal
    sprint.plannedStartDate = input.plannedStartDate
    sprint.plannedEndDate = input.plannedEndDate
    await sprint.save()
    return sprint
  }

  /**
   * Solo se borra de verdad un sprint que nunca llego a iniciarse y no arrastra
   * trabajo. Uno que estuvo en proceso es historia y no se destruye.
   */
  async destroy(sprint: Sprint) {
    if (sprint.status !== 'creado') {
      fail('Solo se puede eliminar un sprint que aún no ha iniciado.', 409, 'SPRINT_NOT_DRAFT')
    }
    const tickets = await TicketSprint.query().where('sprint_id', sprint.id).first()
    if (tickets) {
      fail(
        'El sprint tiene tickets vinculados. Devuélvelos al backlog antes de eliminarlo.',
        409,
        'SPRINT_HAS_TICKETS'
      )
    }
    const others = await SprintMember.query()
      .where('sprint_id', sprint.id)
      .whereNot('user_id', sprint.createdBy)
      .first()
    if (others) {
      fail(
        'El sprint tiene participantes. Retíralos antes de eliminarlo.',
        409,
        'SPRINT_HAS_MEMBERS'
      )
    }
    await sprint.delete()
  }

  async addMember(sprint: Sprint, userId: number, sprintRole: SprintRole) {
    this.assertOpen(sprint)
    const user = await User.query().where('id', userId).where('active', true).first()
    if (!user) fail('El usuario seleccionado no existe o está inactivo.', 422, 'INVALID_MEMBER')
    const active = await this.membershipOf(sprint.id, userId)
    if (active) fail('El usuario ya participa en este sprint.', 409, 'DUPLICATE_MEMBER')
    // Un usuario que salio y vuelve genera una fila nueva: la anterior queda como
    // historial y no se reabre.
    return SprintMember.create({
      sprintId: sprint.id,
      userId,
      sprintRole,
      joinedAt: DateTime.utc(),
    })
  }

  async updateMemberRole(sprint: Sprint, userId: number, sprintRole: SprintRole) {
    this.assertOpen(sprint)
    const membership = await this.membershipOf(sprint.id, userId)
    if (!membership) fail('El usuario no participa en este sprint.', 404, 'MEMBER_NOT_FOUND')
    membership.sprintRole = sprintRole
    await membership.save()
    return membership
  }

  async removeMember(sprint: Sprint, userId: number) {
    this.assertOpen(sprint)
    const membership = await this.membershipOf(sprint.id, userId)
    if (!membership) fail('El usuario no participa en este sprint.', 404, 'MEMBER_NOT_FOUND')
    const assigned = await Ticket.query()
      .where('sprint_id', sprint.id)
      .where('assignee_id', userId)
      .whereNull('archived_at')
      .whereNot('status', 'finalizado')
      .first()
    if (assigned) {
      fail(
        'El usuario tiene tickets activos en el sprint. Reasígnalos antes de retirarlo.',
        409,
        'MEMBER_HAS_TICKETS'
      )
    }
    membership.leftAt = DateTime.utc()
    membership.leftReason = 'removed'
    await membership.save()
    return membership
  }

  /**
   * Vincula tickets del backlog al sprint. Es todo o nada: si uno solo ya participa
   * en otro sprint, no se mueve ninguno, para no dejar la planificacion a medias.
   */
  async attachTickets(sprint: Sprint, ticketIds: number[], actor: User) {
    this.assertOpen(sprint)
    const unique = [...new Set(ticketIds)]
    const created: TicketSprint[] = []
    await db.transaction(async (trx) => {
      for (const ticketId of unique) {
        const ticket = await Ticket.query({ client: trx })
          .where('id', ticketId)
          .whereNull('archived_at')
          .forUpdate()
          .first()
        if (!ticket) fail(`El ticket #${ticketId} no existe.`, 422, 'INVALID_TICKET')

        const active = await TicketSprint.query({ client: trx })
          .where('ticket_id', ticketId)
          .whereNull('left_at')
          .first()
        if (active) {
          fail(
            `El ticket #${ticketId} ya participa en otro sprint.`,
            409,
            'TICKET_ALREADY_IN_SPRINT'
          )
        }

        const participation = await TicketSprint.create(
          { ticketId, sprintId: sprint.id, joinedAt: DateTime.utc() },
          { client: trx }
        )
        const previous = ticket.sprintId
        ticket.sprintId = sprint.id
        ticket.returnedFromSprintId = null
        await ticket.useTransaction(trx).save()
        await this.record(
          trx,
          ticketId,
          actor.id,
          'sprint',
          previous ? String(previous) : null,
          String(sprint.id),
          `Planificado en ${sprint.name}`
        )
        created.push(participation)
      }
    })
    return created
  }

  /**
   * Devuelve un ticket al backlog conservando la participacion como historial.
   * La referencia al sprint de origen es lo que permite explicar en la interfaz
   * por que el ticket volvio.
   */
  async detachTicket(sprint: Sprint, ticketId: number, actor: User) {
    this.assertOpen(sprint)
    await db.transaction(async (trx) => {
      const participation = await TicketSprint.query({ client: trx })
        .where('ticket_id', ticketId)
        .where('sprint_id', sprint.id)
        .whereNull('left_at')
        .forUpdate()
        .first()
      if (!participation) {
        fail('El ticket no participa activamente en este sprint.', 404, 'PARTICIPATION_NOT_FOUND')
      }
      const ticket = await Ticket.query({ client: trx })
        .where('id', ticketId)
        .forUpdate()
        .firstOrFail()

      participation.leftAt = DateTime.utc()
      participation.leftReason = 'removed'
      participation.statusAtExit = ticket.status
      await participation.useTransaction(trx).save()

      ticket.sprintId = null
      ticket.returnedFromSprintId = sprint.id
      await ticket.useTransaction(trx).save()

      await this.record(
        trx,
        ticketId,
        actor.id,
        'sprint',
        String(sprint.id),
        null,
        `Devuelto al backlog desde ${sprint.name}`
      )
    })
  }

  async changeStatus(sprint: Sprint, next: SprintStatus, actor: User) {
    if (sprint.status === 'finalizado') {
      fail('El sprint ya fue cerrado.', 409, 'ALREADY_CLOSED')
    }
    const allowed = SPRINT_TRANSITIONS[sprint.status] ?? []
    if (!allowed.includes(next)) {
      fail(
        `No se permite pasar de "${SPRINT_STATUS_ES[sprint.status]}" a "${SPRINT_STATUS_ES[next]}".`,
        409,
        'INVALID_TRANSITION'
      )
    }
    return next === 'en_proceso' ? this.start(sprint, actor) : this.close(sprint, actor)
  }

  private async start(sprint: Sprint, actor: User) {
    const members = await SprintMember.query().where('sprint_id', sprint.id).whereNull('left_at')
    if (!members.length) {
      fail('Agrega al menos un participante antes de iniciar el sprint.', 409, 'SPRINT_EMPTY_TEAM')
    }
    const tickets = await TicketSprint.query().where('sprint_id', sprint.id).whereNull('left_at')
    if (!tickets.length) {
      fail('Vincula al menos un ticket antes de iniciar el sprint.', 409, 'SPRINT_EMPTY_BACKLOG')
    }

    await db.transaction(async (trx) => {
      const locked = await Sprint.query({ client: trx })
        .where('id', sprint.id)
        .forUpdate()
        .firstOrFail()
      if (locked.status !== 'creado') fail('El sprint ya fue iniciado.', 409, 'INVALID_TRANSITION')
      locked.status = 'en_proceso'
      locked.startedAt = DateTime.utc()
      await locked.save()
    })
    await sprint.refresh()

    // El aviso sale despues del commit: una transaccion revertida no notifica.
    await this.notifyMembers(
      members.map((m) => m.userId),
      actor,
      'Sprint iniciado',
      `${actor.fullName} inició el sprint "${sprint.name}".`,
      `sprint:${sprint.id}:started`
    )
    return { sprint, returned: [] as Ticket[], completed: 0 }
  }

  /**
   * Cierre en una sola transaccion: fecha del servidor, cierre de participaciones y
   * retorno al backlog de lo no finalizado. Si algo falla no se persiste nada y el
   * sprint sigue en proceso.
   */
  private async close(sprint: Sprint, actor: User) {
    const returned: Ticket[] = []
    let completed = 0
    let memberIds: number[] = []

    await db.transaction(async (trx) => {
      const locked = await Sprint.query({ client: trx })
        .where('id', sprint.id)
        .forUpdate()
        .firstOrFail()
      if (locked.status !== 'en_proceso') {
        fail('Solo se puede cerrar un sprint en proceso.', 409, 'INVALID_TRANSITION')
      }
      const closedAt = DateTime.utc()
      locked.status = 'finalizado'
      locked.closedAt = closedAt
      await locked.save()

      const participations = await TicketSprint.query({ client: trx })
        .where('sprint_id', sprint.id)
        .whereNull('left_at')
        .forUpdate()

      for (const participation of participations) {
        const ticket = await Ticket.query({ client: trx })
          .where('id', participation.ticketId)
          .forUpdate()
          .firstOrFail()

        participation.leftAt = closedAt
        participation.leftReason = 'sprint_closed'
        participation.statusAtExit = ticket.status
        await participation.useTransaction(trx).save()

        if (ticket.status === 'finalizado') {
          // El trabajo terminado se queda con el sprint que lo completo.
          completed += 1
          continue
        }
        ticket.sprintId = null
        ticket.returnedFromSprintId = sprint.id
        await ticket.useTransaction(trx).save()
        await this.record(
          trx,
          ticket.id,
          actor.id,
          'sprint',
          String(sprint.id),
          null,
          `Devuelto al backlog por cierre de ${sprint.name}`
        )
        returned.push(ticket)
      }

      const members = await SprintMember.query({ client: trx })
        .where('sprint_id', sprint.id)
        .whereNull('left_at')
        .forUpdate()
      memberIds = members.map((m) => m.userId)
      for (const member of members) {
        member.leftAt = closedAt
        member.leftReason = 'sprint_closed'
        await member.useTransaction(trx).save()
      }
    })
    await sprint.refresh()

    await this.notifyMembers(
      memberIds,
      actor,
      'Sprint cerrado',
      `${actor.fullName} cerró el sprint "${sprint.name}": ${completed} finalizados, ${returned.length} devueltos al backlog.`,
      `sprint:${sprint.id}:closed`
    )
    for (const ticket of returned) {
      if (!ticket.assigneeId) continue
      await this.notifyMembers(
        [ticket.assigneeId],
        actor,
        'Ticket devuelto al backlog',
        `"${ticket.title}" volvió al backlog al cerrarse el sprint "${sprint.name}".`,
        `ticket:${ticket.id}:returned:${sprint.id}`,
        ticket.id
      )
    }
    return { sprint, returned, completed }
  }

  private async notifyMembers(
    userIds: number[],
    actor: User,
    title: string,
    message: string,
    dedupeKey: string,
    ticketId: number | null = null
  ) {
    const targets = userIds.filter((id) => id !== actor.id)
    if (!targets.length) return
    const users = await User.query().whereIn('id', targets).where('active', true)
    for (const user of users) {
      try {
        await this.mails.sprintEvent(user, title, message, `${dedupeKey}:${user.id}`, ticketId)
      } catch {
        // Best-effort: un fallo de notificacion no revierte el cierre del sprint.
      }
    }
  }
}
