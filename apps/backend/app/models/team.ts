import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import TeamMember from '#models/team_member'

export default class Team extends BaseModel {
  @column({ isPrimary: true }) declare id: number
  @column() declare name: string
  @column() declare goal: string | null
  @column() declare createdBy: number
  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'createdBy' }) declare creator: BelongsTo<typeof User>
  @hasMany(() => TeamMember) declare memberships: HasMany<typeof TeamMember>
}
