import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Team from '#models/team'
import User from '#models/user'

export default class TeamMember extends BaseModel {
  @column({ isPrimary: true }) declare id: number
  @column() declare teamId: number
  @column() declare userId: number
  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime

  @belongsTo(() => Team) declare team: BelongsTo<typeof Team>
  @belongsTo(() => User) declare user: BelongsTo<typeof User>
}
