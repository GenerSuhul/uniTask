import { test } from '@japa/runner'
import Role from '#models/role'
import Sprint from '#models/sprint'
import SprintMember from '#models/sprint_member'
import Ticket from '#models/ticket'
import TicketSprint from '#models/ticket_sprint'
import User from '#models/user'

type RoleSlug = 'product_owner' | 'scrum_master' | 'developer'

let counter = 0
function unique() {
  counter += 1
  return `${Date.now()}-${counter}-${Math.random().toString(36).slice(2)}`
}

async function user(roleSlug: RoleSlug) {
  const role = await Role.findByOrFail('slug', roleSlug)
  return User.create({
    fullName: `Sprint ${roleSlug}`,
    email: `sprint-${roleSlug}-${unique()}@test.local`,
    password: 'strong-test-password',
    roleId: role.id,
    active: true,
    authVersion: 1,
  })
}

async function sprint(creator: User, status: 'creado' | 'en_proceso' = 'creado') {
  const created = await Sprint.create({
    name: `Sprint ${unique()}`,
    goal: 'Objetivo de prueba',
    status,
    startedAt: null,
    closedAt: null,
    createdBy: creator.id,
  })
  await SprintMember.create({
    sprintId: created.id,
    userId: creator.id,
    sprintRole: creator.role?.slug ?? 'product_owner',
    joinedAt: created.createdAt,
  })
  return created
}

async function ticket(creator: User, status: Ticket['status'] = 'por_hacer') {
  return Ticket.create({
    title: `Ticket ${unique()}`,
    description: 'Descripción de prueba',
    category: 'tarea',
    priority: 'media',
    status,
    creatorId: creator.id,
    assigneeId: null,
    sprintId: null,
  })
}

const as = (actor: User) => ({ authVersion: actor.authVersion })

test('el sprint nace en estado creado y sin fechas reales del servidor', async ({
  client,
  assert,
}) => {
  const owner = await user('product_owner')
  await owner.load('role')

  const response = await client
    .post('/api/v1/sprints')
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ name: 'Sprint de prueba', goal: 'Validar el ciclo' })

  assert.equal(response.status(), 201)
  assert.equal(response.body().data.status, 'creado')
  assert.isNotOk(response.body().data.startedAt)
  assert.isNotOk(response.body().data.closedAt)

  // Quien crea el sprint queda dentro: un sprint sin responsable no se conduce.
  const membership = await SprintMember.query()
    .where('sprint_id', response.body().data.id)
    .where('user_id', owner.id)
    .first()
  assert.isNotNull(membership)
})

test('un participante duplicado es rechazado con 409', async ({ client, assert }) => {
  const owner = await user('product_owner')
  await owner.load('role')
  const developer = await user('developer')
  const target = await sprint(owner)

  const first = await client
    .post(`/api/v1/sprints/${target.id}/members`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ userId: developer.id, sprintRole: 'developer' })
  assert.equal(first.status(), 201)

  const duplicate = await client
    .post(`/api/v1/sprints/${target.id}/members`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ userId: developer.id, sprintRole: 'developer' })
  assert.equal(duplicate.status(), 409)
  assert.equal(duplicate.body().error.code, 'DUPLICATE_MEMBER')
})

test('un ticket no puede estar en dos sprints a la vez', async ({ client, assert }) => {
  const owner = await user('product_owner')
  await owner.load('role')
  const a = await sprint(owner)
  const b = await sprint(owner)
  const pending = await ticket(owner)

  const attach = await client
    .post(`/api/v1/sprints/${a.id}/tickets`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ ticketIds: [pending.id] })
  assert.equal(attach.status(), 201)

  const conflict = await client
    .post(`/api/v1/sprints/${b.id}/tickets`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ ticketIds: [pending.id] })
  assert.equal(conflict.status(), 409)
  assert.equal(conflict.body().error.code, 'TICKET_ALREADY_IN_SPRINT')

  // La operación es todo o nada: el ticket sigue donde estaba.
  await pending.refresh()
  assert.equal(pending.sprintId, a.id)
})

test('al cerrar el sprint lo no finalizado vuelve al backlog y lo finalizado se queda', async ({
  client,
  assert,
}) => {
  const owner = await user('product_owner')
  await owner.load('role')
  const target = await sprint(owner)
  const pending = await ticket(owner)
  const done = await ticket(owner)

  await client
    .post(`/api/v1/sprints/${target.id}/tickets`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ ticketIds: [pending.id, done.id] })

  done.status = 'finalizado'
  await done.save()

  const started = await client
    .put(`/api/v1/sprints/${target.id}/status`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ status: 'en_proceso' })
  assert.equal(started.status(), 200)
  assert.isOk(started.body().data.sprint.startedAt)

  const closed = await client
    .put(`/api/v1/sprints/${target.id}/status`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ status: 'finalizado' })
  assert.equal(closed.status(), 200)
  assert.equal(closed.body().data.completedTicketsCount, 1)
  assert.lengthOf(closed.body().data.returnedTickets, 1)
  assert.equal(closed.body().data.returnedTickets[0].id, pending.id)

  await pending.refresh()
  await done.refresh()
  assert.isNull(pending.sprintId)
  assert.equal(pending.returnedFromSprintId, target.id)
  assert.equal(done.sprintId, target.id)

  // Las participaciones no se borran: quedan cerradas como historial.
  const participations = await TicketSprint.query().where('sprint_id', target.id)
  assert.lengthOf(participations, 2)
  assert.isTrue(participations.every((p) => p.leftAt !== null))
  assert.isTrue(participations.every((p) => p.leftReason === 'sprint_closed'))
  assert.isTrue(participations.some((p) => p.statusAtExit === 'finalizado'))
})

test('el doble cierre responde 409 en lugar de repetir el efecto', async ({ client, assert }) => {
  const owner = await user('product_owner')
  await owner.load('role')
  const target = await sprint(owner)
  const pending = await ticket(owner)

  await client
    .post(`/api/v1/sprints/${target.id}/tickets`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ ticketIds: [pending.id] })
  await client
    .put(`/api/v1/sprints/${target.id}/status`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ status: 'en_proceso' })
  await client
    .put(`/api/v1/sprints/${target.id}/status`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ status: 'finalizado' })

  const again = await client
    .put(`/api/v1/sprints/${target.id}/status`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ status: 'finalizado' })
  assert.equal(again.status(), 409)
  assert.equal(again.body().error.code, 'ALREADY_CLOSED')
})

test('un ticket devuelto conserva el historial del sprint anterior al pasar al siguiente', async ({
  client,
  assert,
}) => {
  const owner = await user('product_owner')
  await owner.load('role')
  const a = await sprint(owner)
  const b = await sprint(owner)
  const moved = await ticket(owner)

  await client
    .post(`/api/v1/sprints/${a.id}/tickets`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ ticketIds: [moved.id] })
  await client
    .put(`/api/v1/sprints/${a.id}/status`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ status: 'en_proceso' })
  await client
    .put(`/api/v1/sprints/${a.id}/status`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ status: 'finalizado' })

  const replanned = await client
    .post(`/api/v1/sprints/${b.id}/tickets`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ ticketIds: [moved.id] })
  assert.equal(replanned.status(), 201)

  const trace = await client
    .get(`/api/v1/tickets/${moved.id}/sprints`)
    .loginAs(owner)
    .withSession(as(owner))
  assert.equal(trace.status(), 200)
  const participations = trace.body().data
  assert.lengthOf(participations, 2)
  assert.equal(participations[0].sprintId, a.id)
  assert.equal(participations[0].leftReason, 'sprint_closed')
  assert.isNotNull(participations[0].leftAt)
  assert.equal(participations[1].sprintId, b.id)
  assert.isNull(participations[1].leftAt)
})

test('devolver un ticket al backlog registra de qué sprint vino', async ({ client, assert }) => {
  const owner = await user('product_owner')
  await owner.load('role')
  const target = await sprint(owner)
  const moved = await ticket(owner)

  await client
    .post(`/api/v1/sprints/${target.id}/tickets`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ ticketIds: [moved.id] })

  const detach = await client
    .delete(`/api/v1/sprints/${target.id}/tickets/${moved.id}`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
  assert.equal(detach.status(), 204)

  await moved.refresh()
  assert.isNull(moved.sprintId)
  assert.equal(moved.returnedFromSprintId, target.id)

  const backlog = await client
    .get('/api/v1/backlog?origin=devuelto')
    .loginAs(owner)
    .withSession(as(owner))
  assert.equal(backlog.status(), 200)
  assert.include(
    backlog.body().data.map((t: { id: number }) => t.id),
    moved.id
  )
})

test('un desarrollador no puede conducir sprints y no ve los ajenos', async ({
  client,
  assert,
}) => {
  const owner = await user('product_owner')
  await owner.load('role')
  const developer = await user('developer')
  const target = await sprint(owner)

  const create = await client
    .post('/api/v1/sprints')
    .loginAs(developer)
    .withSession(as(developer))
    .withCsrfToken()
    .json({ name: 'No permitido' })
  assert.equal(create.status(), 403)

  // Un sprint que no debe conocer responde 404, no 403: la existencia ya es información.
  const hidden = await client
    .get(`/api/v1/sprints/${target.id}`)
    .loginAs(developer)
    .withSession(as(developer))
  assert.equal(hidden.status(), 404)
})

test('sin sesión la API de sprints responde 401', async ({ client, assert }) => {
  const response = await client.get('/api/v1/sprints')
  assert.equal(response.status(), 401)
})

test('el tablero devuelve las cuatro columnas aunque estén vacías', async ({ client, assert }) => {
  const owner = await user('product_owner')
  await owner.load('role')
  const target = await sprint(owner)

  const board = await client
    .get(`/api/v1/sprints/${target.id}/board`)
    .loginAs(owner)
    .withSession(as(owner))
  assert.equal(board.status(), 200)
  assert.deepEqual(
    board.body().data.columns.map((c: { status: string }) => c.status),
    ['por_hacer', 'en_proceso', 'rechazado', 'finalizado']
  )
})

test('un sprint iniciado no se puede borrar', async ({ client, assert }) => {
  const owner = await user('product_owner')
  await owner.load('role')
  const target = await sprint(owner)
  const pending = await ticket(owner)

  await client
    .post(`/api/v1/sprints/${target.id}/tickets`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ ticketIds: [pending.id] })

  const blocked = await client
    .delete(`/api/v1/sprints/${target.id}`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
  assert.equal(blocked.status(), 409)
  assert.equal(blocked.body().error.code, 'SPRINT_HAS_TICKETS')
})

test('no se puede iniciar un sprint sin tickets', async ({ client, assert }) => {
  const owner = await user('product_owner')
  await owner.load('role')
  const target = await sprint(owner)

  const response = await client
    .put(`/api/v1/sprints/${target.id}/status`)
    .loginAs(owner)
    .withSession(as(owner))
    .withCsrfToken()
    .json({ status: 'en_proceso' })
  assert.equal(response.status(), 409)
  assert.equal(response.body().error.code, 'SPRINT_EMPTY_BACKLOG')
})

test('el dashboard entrega conteos calculados en el servidor', async ({ client, assert }) => {
  const owner = await user('product_owner')
  await owner.load('role')

  const response = await client.get('/api/v1/dashboard').loginAs(owner).withSession(as(owner))
  assert.equal(response.status(), 200)
  const data = response.body().data
  assert.properties(data, [
    'activeSprint',
    'ticketsByStatus',
    'ticketsByPriority',
    'backlog',
    'myTickets',
    'sprints',
  ])
  assert.isNumber(data.backlog.pendiente)
  assert.isNumber(data.backlog.devuelto)
})

test('el Scrum Master puede consultar a quién agregar sin depender de /users', async ({
  client,
  assert,
}) => {
  const owner = await user('product_owner')
  await owner.load('role')
  const master = await user('scrum_master')
  await master.load('role')
  const candidate = await user('developer')

  const target = await sprint(owner)
  await SprintMember.create({
    sprintId: target.id,
    userId: master.id,
    sprintRole: 'scrum_master',
    joinedAt: target.createdAt,
  })

  // /users es exclusivo del Product Owner: el detalle del sprint no puede
  // depender de esa ruta o el Scrum Master no podría componer su equipo.
  const forbidden = await client.get('/api/v1/users').loginAs(master).withSession(as(master))
  assert.equal(forbidden.status(), 403)

  const available = await client
    .get(`/api/v1/sprints/${target.id}/available-users`)
    .loginAs(master)
    .withSession(as(master))
  assert.equal(available.status(), 200)

  const ids = available.body().data.map((u: { id: number }) => u.id)
  assert.include(ids, candidate.id)
  // Quien ya participa no se ofrece de nuevo.
  assert.notInclude(ids, master.id)
})

test('un desarrollador no puede consultar a quién agregar al sprint', async ({
  client,
  assert,
}) => {
  const owner = await user('product_owner')
  await owner.load('role')
  const developer = await user('developer')
  const target = await sprint(owner)
  await SprintMember.create({
    sprintId: target.id,
    userId: developer.id,
    sprintRole: 'developer',
    joinedAt: target.createdAt,
  })

  const response = await client
    .get(`/api/v1/sprints/${target.id}/available-users`)
    .loginAs(developer)
    .withSession(as(developer))
  assert.equal(response.status(), 403)
})
