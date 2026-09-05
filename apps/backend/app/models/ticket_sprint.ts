import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Sprint from '#models/sprint'
import Ticket, { type TicketStatus } from '#models/ticket'
import type { LeftReason } from '#models/sprint_member'

export default class TicketSprint extends BaseModel {
  @column({ isPrimary: true }) declare id: number
  @column() declare ticketId: number
  @column() declare sprintId: number
  @column.dateTime() declare joinedAt: DateTime
  @column.dateTime() declare leftAt: DateTime | null
  @column() declare leftReason: LeftReason | null
  @column() declare statusAtExit: TicketStatus | null
  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime

  @belongsTo(() => Sprint) declare sprint: BelongsTo<typeof Sprint>
  @belongsTo(() => Ticket) declare ticket: BelongsTo<typeof Ticket>
}
