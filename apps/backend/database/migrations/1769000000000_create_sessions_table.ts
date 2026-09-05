import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('sessions', (table) => {
      table.string('id').primary()
      table.text('data', 'longtext').notNullable()
      table.timestamp('expires_at').notNullable().index()
      table.integer('user_id').unsigned().nullable().index()
    })
  }
  async down() {
    this.schema.dropTable('sessions')
  }
}
