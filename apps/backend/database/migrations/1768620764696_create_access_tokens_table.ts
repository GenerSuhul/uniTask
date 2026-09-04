import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('password_reset_tokens', (t) => {
      t.increments('id')
      t.integer('user_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      t.string('token_hash', 64).notNullable().unique()
      t.timestamp('expires_at').notNullable()
      t.timestamp('used_at').nullable()
      t.timestamp('created_at').notNullable()
    })
  }
  async down() {
    this.schema.dropTable('password_reset_tokens')
  }
}
