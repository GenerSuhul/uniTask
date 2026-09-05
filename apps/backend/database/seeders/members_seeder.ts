import { BaseSeeder } from '@adonisjs/lucid/seeders'
import Role from '#models/role'
import Team from '#models/team'
import TeamMember from '#models/team_member'
import User from '#models/user'
import env from '#start/env'

/**
 * Cuentas de trabajo en local, una por cada rol del equipo.
 *
 * Gener también lo crea `main_seeder`; aquí se repite de forma idempotente para
 * que este seeder sea autosuficiente. Al resolverse por correo, no se duplica.
 *
 * Solo en desarrollo: `scripts/prepare-test-db.mjs` ejecuta el seed con
 * NODE_ENV=test y las pruebas Japa crean sus propios usuarios, así que sembrar
 * aquí ensuciaría la base aislada de pruebas.
 *
 * El nombre del archivo importa: Lucid ejecuta los seeders en orden alfabético y
 * este debe correr después de `main_seeder`, que crea los roles y el equipo.
 */
export default class extends BaseSeeder {
  static environment = ['development']

  async run() {
    const password = env.get('DEMO_PASSWORD')?.release()
    if (!password) throw new Error('DEMO_PASSWORD es obligatorio para el seed de desarrollo')

    const people = [
      { fullName: 'Gener Suhul', email: 'gener@unitask.local', role: 'product_owner' },
      { fullName: 'Eric Garcia', email: 'egarciar56@miumg.edu.gt', role: 'scrum_master' },
      { fullName: 'Eliezer Gadiel', email: 'egadiel@unitask.local', role: 'developer' },
    ] as const

    const team = await Team.query().orderBy('id', 'asc').first()

    for (const person of people) {
      const role = await Role.findBy('slug', person.role)
      if (!role) continue

      const user = await User.firstOrCreate(
        { email: person.email },
        {
          fullName: person.fullName,
          password,
          roleId: role.id,
          active: true,
          authVersion: 1,
        }
      )

      // Sin pertenencia al equipo Scrum no aparecen en los selectores de asignación.
      if (team) await TeamMember.firstOrCreate({ teamId: team.id, userId: user.id })
    }
  }
}
