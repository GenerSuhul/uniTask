import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('notifications', (table) => {
      table.increments('id')
      table
        .integer('user_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table
        .integer('ticket_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('tickets')
        .onDelete('SET NULL')
      table.string('type', 40).notNullable()
      table.string('title', 160).notNullable()
      table.string('message', 500).notNullable()
      table.string('dedupe_key', 191).notNullable().unique()
      table.timestamp('read_at').nullable()
      table.timestamp('created_at').notNullable()
      table.index(['user_id', 'read_at'])
      table.index(['ticket_id'])
    })
  }

  async down() {
    this.schema.dropTable('notifications')
  }
}
