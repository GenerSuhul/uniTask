import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Ticket from '#models/ticket'
import User from '#models/user'
export default class TicketHistory extends BaseModel {
  @column({ isPrimary: true }) declare id: number
  @column() declare ticketId: number
  @column() declare userId: number
  @column() declare field: string
  @column() declare oldValue: string | null
  @column() declare newValue: string | null
  @column() declare comment: string | null
  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @belongsTo(() => Ticket) declare ticket: BelongsTo<typeof Ticket>
  @belongsTo(() => User) declare user: BelongsTo<typeof User>
}
