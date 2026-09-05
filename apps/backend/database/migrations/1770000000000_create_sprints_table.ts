import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('sprints', (table) => {
      table.increments('id')
      table.string('name', 120).notNullable()
      table.string('goal', 500).nullable()
      table.enum('status', ['creado', 'en_proceso', 'finalizado']).notNullable().defaultTo('creado')
      table.date('planned_start_date').nullable()
      table.date('planned_end_date').nullable()
      table.timestamp('started_at').nullable()
      table.timestamp('closed_at').nullable()
      table
        .integer('created_by')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.index(['status'])
    })
  }

  async down() {
    this.schema.dropTable('sprints')
  }
}
