import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import SprintMember from '#models/sprint_member'
import TicketSprint from '#models/ticket_sprint'

export const SPRINT_STATUSES = ['creado', 'en_proceso', 'finalizado'] as const
export type SprintStatus = (typeof SPRINT_STATUSES)[number]

export default class Sprint extends BaseModel {
  @column({ isPrimary: true }) declare id: number
  @column() declare name: string
  @column() declare goal: string | null
  @column() declare status: SprintStatus
  @column.date() declare plannedStartDate: DateTime | null
  @column.date() declare plannedEndDate: DateTime | null
  @column.dateTime() declare startedAt: DateTime | null
  @column.dateTime() declare closedAt: DateTime | null
  @column() declare createdBy: number
  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'createdBy' }) declare creator: BelongsTo<typeof User>
  @hasMany(() => SprintMember) declare memberships: HasMany<typeof SprintMember>
  @hasMany(() => TicketSprint) declare participations: HasMany<typeof TicketSprint>
}
