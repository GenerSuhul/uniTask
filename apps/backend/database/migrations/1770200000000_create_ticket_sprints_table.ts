import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('ticket_sprints', (table) => {
      table.increments('id')
      table
        .integer('ticket_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('tickets')
        .onDelete('CASCADE')
      table
        .integer('sprint_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('sprints')
        .onDelete('CASCADE')
      table.timestamp('joined_at').notNullable()
      table.timestamp('left_at').nullable()
      table.enum('left_reason', ['sprint_closed', 'removed']).nullable()
      table
        .enum('status_at_exit', ['por_hacer', 'en_proceso', 'rechazado', 'finalizado'])
        .nullable()
      table.timestamp('created_at').notNullable()
      table.index(['sprint_id', 'left_at'])
      table.index(['ticket_id', 'joined_at'])
    })

    // Unicidad activa global: un ticket participa como maximo en un sprint a la vez.
    // Las participaciones cerradas quedan como historial y no chocan con el indice.
    this.schema.raw(
      'ALTER TABLE ticket_sprints ADD COLUMN active_flag TINYINT(1) ' +
        'GENERATED ALWAYS AS (IF(left_at IS NULL, 1, NULL)) STORED'
    )
    this.schema.raw(
      'ALTER TABLE ticket_sprints ADD CONSTRAINT ticket_sprints_active_unique ' +
        'UNIQUE (ticket_id, active_flag)'
    )
  }

  async down() {
    this.schema.dropTable('ticket_sprints')
  }
}
