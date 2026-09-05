import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    // sprint_id ya existia como columna suelta sin integridad referencial.
    // Aqui se convierte en clave foranea real y se agrega el origen del retorno,
    // que es lo que permite explicar en el backlog de que sprint volvio un ticket.
    this.schema.alterTable('tickets', (table) => {
      table.foreign('sprint_id').references('id').inTable('sprints').onDelete('SET NULL')
      table
        .integer('returned_from_sprint_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('sprints')
        .onDelete('SET NULL')
    })
  }

  async down() {
    this.schema.alterTable('tickets', (table) => {
      table.dropForeign('sprint_id')
      table.dropColumn('returned_from_sprint_id')
    })
  }
}
