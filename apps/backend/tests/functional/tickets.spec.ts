import { test } from '@japa/runner'
import User from '#models/user'
import Ticket from '#models/ticket'

async function makeUser(overrides: Partial<any> = {}) {
  const role = await import('#models/role').then(m => m.default)
  const productOwner = await role.findByOrFail('slug', 'product_owner')
  const developer = await role.findByOrFail('slug', 'developer')
  const r = overrides.role ?? 'developer'
  const roleId = r === 'product_owner' ? productOwner.id : developer.id
  const email = overrides.email ?? `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.local`
  return User.create({ fullName: overrides.fullName ?? 'Usuario de prueba', email, password: 'strong-test-password', roleId, active: true, authVersion: 1 })
}

test('product owner can create, assign and change a ticket status', async ({ client, assert }) => {
  const owner = await makeUser({ role: 'product_owner' })
  const dev = await makeUser({ role: 'developer' })
  await Ticket.query().where('assignee_id', dev.id).orWhere('creator_id', owner.id).delete()

  const createRes = await client.post('/api/v1/tickets').loginAs(owner).json({
    title: 'Configurar CI', description: 'Correr lint y typecheck', category: 'tarea', priority: 'media', assigneeId: dev.id,
  })
  assert.equal(createRes.status(), 201)
  const id = createRes.body().data.id

  const assignRes = await client.put(`/api/v1/tickets/${id}/assignee`).loginAs(owner).json({ assigneeId: dev.id })
  assert.equal(assignRes.status(), 200)

  const statusRes = await client.post(`/api/v1/tickets/${id}/status`).loginAs(dev).json({ status: 'en_proceso' })
  assert.equal(statusRes.status(), 200)
  assert.equal(statusRes.body().data.status, 'en_proceso')

  const commentRes = await client.post(`/api/v1/tickets/${id}/comments`).loginAs(dev).json({ content: 'Avanzando la tarea.' })
  assert.equal(commentRes.status(), 201)

  const historyRes = await client.get(`/api/v1/tickets/${id}/history`).loginAs(dev)
  assert.equal(historyRes.status(), 200)
  assert.isAtLeast(historyRes.body().data.length, 3)
})

test('invalid status transition is rejected', async ({ client, assert }) => {
  const owner = await makeUser({ role: 'product_owner' })
  const t = await Ticket.create({ title: 'Sin transición directa', category: 'tarea', priority: 'baja', status: 'por_hacer', creatorId: owner.id })
  const res = await client.post(`/api/v1/tickets/${t.id}/status`).loginAs(owner).json({ status: 'finalizado' })
  assert.equal(res.status(), 422)
  await t.delete()
})

test('a developer cannot reassign a ticket', async ({ client, assert }) => {
  const owner = await makeUser({ role: 'product_owner' })
  const dev = await makeUser({ role: 'developer' })
  const t = await Ticket.create({ title: 'Asignación restringida', category: 'tarea', priority: 'media', status: 'por_hacer', creatorId: owner.id })
  const res = await client.put(`/api/v1/tickets/${t.id}/assignee`).loginAs(dev).json({ assigneeId: dev.id })
  assert.equal(res.status(), 403)
  await t.delete()
})

test('ticket with history cannot be deleted', async ({ client, assert }) => {
  const owner = await makeUser({ role: 'product_owner' })
  const t = await Ticket.create({ title: 'Con trazabilidad', category: 'mejora', priority: 'alta', status: 'finalizado', creatorId: owner.id })
  await client.post(`/api/v1/tickets/${t.id}/comments`).loginAs(owner).json({ content: 'Comentario de trazabilidad.' })
  const res = await client.delete(`/api/v1/tickets/${t.id}`).loginAs(owner)
  assert.equal(res.status(), 409)
  await Ticket.query().where('id', t.id).delete()
})
