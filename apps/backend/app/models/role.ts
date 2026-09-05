import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
export default class Role extends BaseModel {
  @column({ isPrimary: true }) declare id: number
  @column() declare slug: 'product_owner' | 'scrum_master' | 'developer'
  @column() declare name: string
  @hasMany(() => User) declare users: HasMany<typeof User>
}
