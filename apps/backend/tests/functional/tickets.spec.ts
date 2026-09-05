import { test } from '@japa/runner'
import User from '#models/user'
import Ticket from '#models/ticket'
import Team from '#models/team'
import TeamMember from '#models/team_member'

async function makeUser(overrides: Partial<any> = {}) {
  const role = await import('#models/role').then((m) => m.default)
  const productOwner = await role.findByOrFail('slug', 'product_owner')
  const developer = await role.findByOrFail('slug', 'developer')
  const r = overrides.role ?? 'developer'
  const roleId = r === 'product_owner' ? productOwner.id : developer.id
  const email =
    overrides.email ?? `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.local`
  const created = await User.create({
    fullName: overrides.fullName ?? 'Usuario de prueba',
    email,
    password: 'strong-test-password',
    roleId,
    active: true,
    authVersion: 1,
  })
  if (r === 'developer') {
    const team = await Team.first()
    if (team) await TeamMember.firstOrCreate({ teamId: team.id, userId: created.id })
  }
  return created
}

test('product owner can create, assign and change a ticket status', async ({ client, assert }) => {
  const owner = await makeUser({ role: 'product_owner' })
  const dev = await makeUser({ role: 'developer' })
  await Ticket.query().where('assignee_id', dev.id).orWhere('creator_id', owner.id).delete()

  const createRes = await client
    .post('/api/v1/tickets')
    .loginAs(owner)
    .withSession({ authVersion: owner.authVersion })
    .withCsrfToken()
    .json({
      title: 'Configurar CI',
      description: 'Correr lint y typecheck',
      category: 'tarea',
      priority: 'media',
      assigneeId: dev.id,
    })
  assert.equal(createRes.status(), 201)
  const id = createRes.body().data.id

  const assignRes = await client
    .put(`/api/v1/tickets/${id}/assignee`)
    .loginAs(owner)
    .withSession({ authVersion: owner.authVersion })
    .withCsrfToken()
    .json({ assigneeId: dev.id })
  assert.equal(assignRes.status(), 200)

  const statusRes = await client
    .post(`/api/v1/tickets/${id}/status`)
    .loginAs(dev)
    .withSession({ authVersion: dev.authVersion })
    .withCsrfToken()
    .json({ status: 'en_proceso' })
  assert.equal(statusRes.status(), 200)
  assert.equal(statusRes.body().data.status, 'en_proceso')

  const commentRes = await client
    .post(`/api/v1/tickets/${id}/comments`)
    .loginAs(dev)
    .withSession({ authVersion: dev.authVersion })
    .withCsrfToken()
    .json({ content: 'Avanzando la tarea.' })
  assert.equal(commentRes.status(), 201)

  const historyRes = await client
    .get(`/api/v1/tickets/${id}/history`)
    .loginAs(dev)
    .withSession({ authVersion: dev.authVersion })
  assert.equal(historyRes.status(), 200)
  assert.isAtLeast(historyRes.body().data.length, 3)
})

test('invalid status transition is rejected', async ({ client, assert }) => {
  const owner = await makeUser({ role: 'product_owner' })
  const t = await Ticket.create({
    title: 'Sin transición directa',
    category: 'tarea',
    priority: 'baja',
    status: 'por_hacer',
    creatorId: owner.id,
  })
  const res = await client
    .post(`/api/v1/tickets/${t.id}/status`)
    .loginAs(owner)
    .withSession({ authVersion: owner.authVersion })
    .withCsrfToken()
    .json({ status: 'finalizado' })
  assert.equal(res.status(), 422)
  await t.delete()
})

test('a developer cannot reassign a ticket', async ({ client, assert }) => {
  const owner = await makeUser({ role: 'product_owner' })
  const dev = await makeUser({ role: 'developer' })
  const t = await Ticket.create({
    title: 'Asignación restringida',
    category: 'tarea',
    priority: 'media',
    status: 'por_hacer',
    creatorId: owner.id,
  })
  const res = await client
    .put(`/api/v1/tickets/${t.id}/assignee`)
    .loginAs(dev)
    .withSession({ authVersion: dev.authVersion })
    .withCsrfToken()
    .json({ assigneeId: dev.id })
  assert.equal(res.status(), 403)
  await t.delete()
})

test('delete archives a ticket while preserving its history', async ({ client, assert }) => {
  const owner = await makeUser({ role: 'product_owner' })
  const t = await Ticket.create({
    title: 'Con trazabilidad',
    category: 'mejora',
    priority: 'alta',
    status: 'finalizado',
    creatorId: owner.id,
  })
  await client
    .post(`/api/v1/tickets/${t.id}/comments`)
    .loginAs(owner)
    .withSession({ authVersion: owner.authVersion })
    .withCsrfToken()
    .json({ content: 'Comentario de trazabilidad.' })
  const res = await client
    .delete(`/api/v1/tickets/${t.id}`)
    .loginAs(owner)
    .withSession({ authVersion: owner.authVersion })
    .withCsrfToken()
  assert.equal(res.status(), 204)
  await t.refresh()
  assert.isNotNull(t.archivedAt)
  const hidden = await client
    .get(`/api/v1/tickets/${t.id}`)
    .loginAs(owner)
    .withSession({ authVersion: owner.authVersion })
  assert.equal(hidden.status(), 404)
})

test('developer cannot modify or comment on somebody else ticket', async ({ client, assert }) => {
  const owner = await makeUser({ role: 'product_owner' })
  const assigned = await makeUser({ role: 'developer' })
  const stranger = await makeUser({ role: 'developer' })
  const t = await Ticket.create({
    title: 'Trabajo ajeno',
    category: 'tarea',
    priority: 'media',
    status: 'por_hacer',
    creatorId: owner.id,
    assigneeId: assigned.id,
  })
  const update = await client
    .put(`/api/v1/tickets/${t.id}`)
    .loginAs(stranger)
    .withSession({ authVersion: stranger.authVersion })
    .withCsrfToken()
    .json({ title: 'Intento no autorizado' })
  const status = await client
    .post(`/api/v1/tickets/${t.id}/status`)
    .loginAs(stranger)
    .withSession({ authVersion: stranger.authVersion })
    .withCsrfToken()
    .json({ status: 'en_proceso' })
  const comment = await client
    .post(`/api/v1/tickets/${t.id}/comments`)
    .loginAs(stranger)
    .withSession({ authVersion: stranger.authVersion })
    .withCsrfToken()
    .json({ content: 'No debería guardarse' })
  assert.equal(update.status(), 403)
  assert.equal(status.status(), 403)
  assert.equal(comment.status(), 403)
})
