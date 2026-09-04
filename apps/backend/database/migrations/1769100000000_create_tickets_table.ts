import { BaseSchema } from '@adonisjs/lucid/schema'
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('tickets', (t) => {
      t.increments('id')
      t.string('title', 200).notNullable()
      t.text('description', 'mediumtext').nullable()
      t.enum('category', ['tarea', 'mejora', 'error']).notNullable().defaultTo('tarea')
      t.enum('priority', ['baja', 'media', 'alta']).notNullable().defaultTo('media')
      t.enum('status', ['por_hacer', 'en_proceso', 'rechazado', 'finalizado'])
        .notNullable()
        .defaultTo('por_hacer')
      t.integer('creator_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('RESTRICT')
      t.integer('assignee_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
      t.integer('sprint_id').unsigned().nullable().index()
      t.timestamp('created_at').notNullable()
      t.timestamp('updated_at').nullable()
      t.index(['status', 'priority'])
      t.index(['assignee_id'])
    })
  }
  async down() {
    this.schema.dropTable('tickets')
  }
}
