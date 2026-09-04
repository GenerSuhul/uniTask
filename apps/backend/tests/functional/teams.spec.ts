import { test } from '@japa/runner'
import Role from '#models/role'
import Team from '#models/team'
import TeamMember from '#models/team_member'
import User from '#models/user'

async function user(roleSlug: 'product_owner' | 'developer') {
  const role = await Role.findByOrFail('slug', roleSlug)
  return User.create({
    fullName: roleSlug === 'product_owner' ? 'Owner Equipo' : 'Developer Equipo',
    email: `team-${roleSlug}-${Date.now()}-${Math.random().toString(36).slice(2)}@test.local`,
    password: 'strong-test-password',
    roleId: role.id,
    active: true,
    authVersion: 1,
  })
}

test('product owner adds and removes a Scrum team member', async ({ client, assert }) => {
  const owner = await user('product_owner')
  const developer = await user('developer')
  const team = await Team.firstOrFail()

  const add = await client
    .post(`/api/v1/teams/${team.id}/members`)
    .loginAs(owner)
    .withSession({ authVersion: owner.authVersion })
    .withCsrfToken()
    .json({ userId: developer.id })
  assert.equal(add.status(), 201)
  await TeamMember.query().where('team_id', team.id).where('user_id', developer.id).firstOrFail()

  const assignable = await client
    .get('/api/v1/tickets/assignable-users')
    .loginAs(owner)
    .withSession({ authVersion: owner.authVersion })
  assert.equal(assignable.status(), 200)
  assert.include(
    assignable.body().data.map((candidate: { id: number }) => candidate.id),
    developer.id
  )

  const remove = await client
    .delete(`/api/v1/teams/${team.id}/members/${developer.id}`)
    .loginAs(owner)
    .withSession({ authVersion: owner.authVersion })
    .withCsrfToken()
  assert.equal(remove.status(), 204)
  assert.isNull(
    await TeamMember.query().where('team_id', team.id).where('user_id', developer.id).first()
  )
})

test('developer can inspect the team but cannot administer memberships', async ({
  client,
  assert,
}) => {
  const developer = await user('developer')
  const candidate = await user('developer')
  const team = await Team.firstOrFail()

  const list = await client
    .get('/api/v1/teams')
    .loginAs(developer)
    .withSession({ authVersion: developer.authVersion })
  const forbidden = await client
    .post(`/api/v1/teams/${team.id}/members`)
    .loginAs(developer)
    .withSession({ authVersion: developer.authVersion })
    .withCsrfToken()
    .json({ userId: candidate.id })

  assert.equal(list.status(), 200)
  assert.equal(forbidden.status(), 403)
})
