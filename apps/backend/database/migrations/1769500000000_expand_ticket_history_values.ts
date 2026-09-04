import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('ticket_histories', (table) => {
      table.text('old_value', 'mediumtext').nullable().alter()
      table.text('new_value', 'mediumtext').nullable().alter()
    })
  }

  async down() {
    this.schema.alterTable('ticket_histories', (table) => {
      table.string('old_value', 100).nullable().alter()
      table.string('new_value', 100).nullable().alter()
    })
  }
}
