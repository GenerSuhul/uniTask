import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Sprint from '#models/sprint'
import User from '#models/user'

export const SPRINT_ROLES = ['product_owner', 'scrum_master', 'developer'] as const
export type SprintRole = (typeof SPRINT_ROLES)[number]
export type LeftReason = 'sprint_closed' | 'removed'

export default class SprintMember extends BaseModel {
  @column({ isPrimary: true }) declare id: number
  @column() declare sprintId: number
  @column() declare userId: number
  @column() declare sprintRole: SprintRole
  @column.dateTime() declare joinedAt: DateTime
  @column.dateTime() declare leftAt: DateTime | null
  @column() declare leftReason: LeftReason | null
  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime

  @belongsTo(() => Sprint) declare sprint: BelongsTo<typeof Sprint>
  @belongsTo(() => User) declare user: BelongsTo<typeof User>
}
