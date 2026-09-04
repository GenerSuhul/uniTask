import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('ticket_comments', (t) => {
      t.increments('id')
      t.integer('ticket_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('tickets')
        .onDelete('CASCADE')
      t.integer('user_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
      t.text('content', 'mediumtext').notNullable()
      t.timestamp('created_at').notNullable()
      t.index(['ticket_id'])
    })
  }
  async down() {
    this.schema.dropTable('ticket_comments')
  }
}
