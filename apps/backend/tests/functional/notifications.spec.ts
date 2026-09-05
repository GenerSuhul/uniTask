import { test } from '@japa/runner'
import Notification from '#models/notification'
import Role from '#models/role'
import Team from '#models/team'
import TeamMember from '#models/team_member'
import User from '#models/user'

async function user(roleSlug: 'product_owner' | 'developer') {
  const role = await Role.findByOrFail('slug', roleSlug)
  const created = await User.create({
    fullName: roleSlug === 'product_owner' ? 'Owner Notificaciones' : 'Developer Notificaciones',
    email: `notify-${roleSlug}-${Date.now()}-${Math.random().toString(36).slice(2)}@test.local`,
    password: 'strong-test-password',
    roleId: role.id,
    active: true,
    authVersion: 1,
  })
  const team = await Team.firstOrFail()
  await TeamMember.firstOrCreate({ teamId: team.id, userId: created.id })
  return created
}

test('ticket assignment creates one persistent notification for its recipient', async ({
  client,
  assert,
}) => {
  const owner = await user('product_owner')
  const developer = await user('developer')

  const created = await client
    .post('/api/v1/tickets')
    .loginAs(owner)
    .withSession({ authVersion: owner.authVersion })
    .withCsrfToken()
    .json({
      title: 'Notificar asignación',
      category: 'tarea',
      priority: 'alta',
      assigneeId: developer.id,
    })
  assert.equal(created.status(), 201)
  const ticketId = created.body().data.id

  const repeated = await client
    .put(`/api/v1/tickets/${ticketId}/assignee`)
    .loginAs(owner)
    .withSession({ authVersion: owner.authVersion })
    .withCsrfToken()
    .json({ assigneeId: developer.id })
  assert.equal(repeated.status(), 200)

  const inbox = await client
    .get('/api/v1/notifications')
    .loginAs(developer)
    .withSession({ authVersion: developer.authVersion })
  assert.equal(inbox.status(), 200)
  assert.equal(inbox.body().unread, 1)
  assert.equal(inbox.body().data[0].type, 'ticket_assigned')
  assert.equal(inbox.body().data[0].ticketId, ticketId)
  assert.equal(
    await Notification.query()
      .where('ticket_id', ticketId)
      .count('* as total')
      .then((r) => Number(r[0].$extras.total)),
    1
  )
})

test('only the recipient can read a notification and can mark the inbox', async ({
  client,
  assert,
}) => {
  const owner = await user('product_owner')
  const developer = await user('developer')
  const notification = await Notification.create({
    userId: developer.id,
    ticketId: null,
    type: 'ticket_updated',
    title: 'Cambio disponible',
    message: 'Se actualizó un ticket.',
    dedupeKey: `test:${developer.id}:${Date.now()}`,
    readAt: null,
  })

  const forbidden = await client
    .put(`/api/v1/notifications/${notification.id}/read`)
    .loginAs(owner)
    .withSession({ authVersion: owner.authVersion })
    .withCsrfToken()
  assert.equal(forbidden.status(), 404)

  const read = await client
    .put(`/api/v1/notifications/${notification.id}/read`)
    .loginAs(developer)
    .withSession({ authVersion: developer.authVersion })
    .withCsrfToken()
  assert.equal(read.status(), 200)
  assert.isNotNull(read.body().data.readAt)

  const all = await client
    .put('/api/v1/notifications/read-all')
    .loginAs(developer)
    .withSession({ authVersion: developer.authVersion })
    .withCsrfToken()
  assert.equal(all.status(), 200)
})
