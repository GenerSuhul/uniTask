import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('roles', (t) => {
      t.increments('id')
      t.string('slug', 40).notNullable().unique()
      t.string('name', 80).notNullable()
    })
    this.schema.createTable('users', (t) => {
      t.increments('id')
      t.string('full_name', 150).notNullable()
      t.string('email', 254).notNullable().unique()
      t.string('password').notNullable()
      t.integer('role_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('roles')
        .onDelete('RESTRICT')
      t.boolean('active').notNullable().defaultTo(true)
      t.integer('auth_version').unsigned().notNullable().defaultTo(1)
      t.timestamp('created_at').notNullable()
      t.timestamp('updated_at').nullable()
    })
  }
  async down() {
    this.schema.dropTable('users')
    this.schema.dropTable('roles')
  }
}
