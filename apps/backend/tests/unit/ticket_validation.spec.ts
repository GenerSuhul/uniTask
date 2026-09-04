import { test } from '@japa/runner'
import {
  ticketStoreValidator,
  ticketStatusValidator,
  commentStoreValidator,
} from '#validators/tickets'

test('ticket creation requires a valid category and priority', async ({ assert }) => {
  await assert.rejects(() =>
    ticketStoreValidator.validate({ title: 'Tarea', category: 'invalida', priority: 'media' }),
  )
  await assert.rejects(() =>
    ticketStoreValidator.validate({ title: 'Tarea', category: 'tarea', priority: 'urgente' }),
  )
})

test('ticket creation rejects empty or short titles', async ({ assert }) => {
  await assert.rejects(() =>
    ticketStoreValidator.validate({ title: 'xx', category: 'tarea', priority: 'media' }),
  )
})

test('ticket status validates against known states', async ({ assert }) => {
  const data = await ticketStatusValidator.validate({ status: 'finalizado' })
  assert.equal(data.status, 'finalizado')
  await assert.rejects(() =>
    ticketStatusValidator.validate({ status: 'en_cuarentena' }),
  )
})

test('comment cannot be empty', async ({ assert }) => {
  await assert.rejects(() => commentStoreValidator.validate({ content: '   ' }))
  const data = await commentStoreValidator.validate({ content: 'Un avance para la semana.' })
  assert.equal(data.content, 'Un avance para la semana.')
})
