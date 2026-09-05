import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('sprint_members', (table) => {
      table.increments('id')
      table
        .integer('sprint_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('sprints')
        .onDelete('CASCADE')
      table
        .integer('user_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE')
      table
        .enum('sprint_role', ['product_owner', 'scrum_master', 'developer'])
        .notNullable()
        .defaultTo('developer')
      table.timestamp('joined_at').notNullable()
      table.timestamp('left_at').nullable()
      table.enum('left_reason', ['sprint_closed', 'removed']).nullable()
      table.timestamp('created_at').notNullable()
      table.index(['user_id'])
      table.index(['sprint_id', 'left_at'])
    })

    // MySQL no admite indices unicos parciales. La columna generada vale 1 mientras
    // la participacion esta activa y NULL cuando termino: el indice unico solo
    // restringe las filas activas y permite reingresos historicos del mismo usuario.
    this.schema.raw(
      'ALTER TABLE sprint_members ADD COLUMN active_flag TINYINT(1) ' +
        'GENERATED ALWAYS AS (IF(left_at IS NULL, 1, NULL)) STORED'
    )
    this.schema.raw(
      'ALTER TABLE sprint_members ADD CONSTRAINT sprint_members_active_unique ' +
        'UNIQUE (sprint_id, user_id, active_flag)'
    )
  }

  async down() {
    this.schema.dropTable('sprint_members')
  }
}
