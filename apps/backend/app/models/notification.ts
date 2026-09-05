import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Ticket from '#models/ticket'
import User from '#models/user'

export default class Notification extends BaseModel {
  @column({ isPrimary: true }) declare id: number
  @column() declare userId: number
  @column() declare ticketId: number | null
  @column() declare type: 'ticket_assigned' | 'ticket_status' | 'ticket_updated' | 'sprint_event'
  @column() declare title: string
  @column() declare message: string
  @column({ serializeAs: null }) declare dedupeKey: string
  @column.dateTime() declare readAt: DateTime | null
  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime

  @belongsTo(() => User) declare user: BelongsTo<typeof User>
  @belongsTo(() => Ticket) declare ticket: BelongsTo<typeof Ticket>
}
