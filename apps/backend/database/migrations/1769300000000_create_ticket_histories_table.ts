import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('ticket_histories', (t) => {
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
      t.string('field', 30).notNullable()
      t.text('old_value', 'mediumtext').nullable()
      t.text('new_value', 'mediumtext').nullable()
      t.text('comment', 'mediumtext').nullable()
      t.timestamp('created_at').notNullable()
      t.index(['ticket_id', 'created_at'])
    })
  }
  async down() {
    this.schema.dropTable('ticket_histories')
  }
}
