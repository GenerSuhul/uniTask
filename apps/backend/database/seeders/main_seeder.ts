import { BaseSeeder } from '@adonisjs/lucid/seeders'
import Role from '#models/role'
import User from '#models/user'
import env from '#start/env'
import Team from '#models/team'
import TeamMember from '#models/team_member'
export default class extends BaseSeeder {
  static environment = ['development', 'test']
  async run() {
    for (const [slug, name] of [
      ['product_owner', 'Product Owner'],
      ['scrum_master', 'Scrum Master'],
      ['developer', 'Developer'],
    ] as const) {
      await Role.updateOrCreate({ slug }, { name })
    }
    const password = env.get('DEMO_PASSWORD')?.release()
    if (!password) throw new Error('DEMO_PASSWORD es obligatorio para el seed de desarrollo')
    const role = await Role.findByOrFail('slug', 'product_owner')
    const owner = await User.firstOrCreate(
      { email: 'gener@unitask.local' },
      { fullName: 'Gener Suhul', password, roleId: role.id, active: true, authVersion: 1 }
    )
    const team = await Team.firstOrCreate(
      { name: 'Equipo uniTask' },
      {
        goal: 'Planificar y entregar el proyecto académico con prácticas Scrum.',
        createdBy: owner.id,
      }
    )
    await TeamMember.firstOrCreate({ teamId: team.id, userId: owner.id })
  }
}
