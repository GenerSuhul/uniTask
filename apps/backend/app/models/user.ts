import { DateTime } from 'luxon'
import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import Role from '#models/role'
export default class User extends compose(BaseModel, withAuthFinder(hash)) {
  @column({ isPrimary: true }) declare id: number
  @column() declare fullName: string
  @column() declare email: string
  @column({ serializeAs: null }) declare password: string
  @column() declare roleId: number
  @column() declare active: boolean
  @column({ serializeAs: null }) declare authVersion: number
  @column.dateTime({ autoCreate: true }) declare createdAt: DateTime
  @column.dateTime({ autoCreate: true, autoUpdate: true }) declare updatedAt: DateTime | null
  @belongsTo(() => Role) declare role: BelongsTo<typeof Role>
  get initials() {
    return this.fullName
      .split(' ')
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase()
  }
}
