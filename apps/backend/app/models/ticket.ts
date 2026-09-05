import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import TicketComment from '#models/ticket_comment'
import TicketHistory from '#models/ticket_history'
import Sprint from '#models/sprint'
import TicketSprint from '#models/ticket_sprint'

export const TICKET_CATEGORIES = ['tarea', 'mejora', 'error'] as const
export const TICKET_PRIORITIES = ['baja', 'media', 'alta'] as const
export const TICKET_STATUSES = ['por_hacer', 'en_proceso', 'rechazado', 'finalizado'] as const
export type TicketCategory = (typeof TICKET_CATEGORIES)[number]
export type TicketPriority = (typeof TICKET_PRIORITIES)[number]
export type TicketStatus = (typeof TICKET_STATUSES)[number]

export default class Ticket extends BaseModel {
  @column({ isPrimary: true }) declare id: number
  @column() declare title: string
  @column() declare description: string | null
  @column() declare category: TicketCategory
  @column() declare priority: TicketPriority
  @column() declare status: TicketStatus
  @column() declare creatorId: number
  @column() declare assigneeId: number | null
  @column() declare sprintId: number | null
  @column() declare returnedFromSprintId: number | null
  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime | null
  @column.dateTime() declare archivedAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'creatorId' }) declare creator: BelongsTo<typeof User>
  @belongsTo(() => User, { foreignKey: 'assigneeId' }) declare assignee: BelongsTo<typeof User>
  @hasMany(() => TicketComment) declare comments: HasMany<typeof TicketComment>
  @hasMany(() => TicketHistory) declare histories: HasMany<typeof TicketHistory>
  @belongsTo(() => Sprint, { foreignKey: 'sprintId' }) declare sprint: BelongsTo<typeof Sprint>
  @belongsTo(() => Sprint, { foreignKey: 'returnedFromSprintId' })
  declare returnedFromSprint: BelongsTo<typeof Sprint>
  @hasMany(() => TicketSprint) declare sprintParticipations: HasMany<typeof TicketSprint>
}
