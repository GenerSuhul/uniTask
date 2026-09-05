import { createHash } from 'node:crypto'
import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import Role from '#models/role'
import User from '#models/user'

async function developer() {
  const role = await Role.findByOrFail('slug', 'developer')
  return User.create({
    fullName: 'Developer Seguridad',
    email: `security-${Date.now()}-${Math.random().toString(36).slice(2)}@test.local`,
    password: 'strong-test-password',
    roleId: role.id,
    active: true,
    authVersion: 1,
  })
}

test('state-changing endpoint rejects a request without CSRF', async ({ client, assert }) => {
  const response = await client
    .post('/api/v1/auth/forgot-password')
    .json({ email: 'unknown@test.local' })
  assert.equal(response.status(), 403)
})

test('expired and unknown password-reset tokens are rejected', async ({ client, assert }) => {
  const user = await developer()
  const token = 'a'.repeat(64)
  await db.table('password_reset_tokens').insert({
    user_id: user.id,
    token_hash: createHash('sha256').update(token).digest('hex'),
    expires_at: new Date(Date.now() - 60_000),
    created_at: new Date(Date.now() - 120_000),
  })
  const expired = await client
    .post('/api/v1/auth/reset-password')
    .withCsrfToken()
    .json({ token, password: 'another-strong-password' })
  const unknown = await client
    .post('/api/v1/auth/reset-password')
    .withCsrfToken()
    .json({ token: 'b'.repeat(64), password: 'another-strong-password' })
  assert.equal(expired.status(), 400)
  assert.equal(unknown.status(), 400)
})

test('developer cannot elevate role or administer users', async ({ client, assert }) => {
  const user = await developer()
  const owner = await Role.findByOrFail('slug', 'product_owner')
  const adminAttempt = await client
    .put(`/api/v1/users/${user.id}`)
    .loginAs(user)
    .withSession({ authVersion: user.authVersion })
    .withCsrfToken()
    .json({ fullName: user.fullName, email: user.email, roleId: owner.id, active: true })
  const profileAttempt = await client
    .put('/api/v1/profile')
    .loginAs(user)
    .withSession({ authVersion: user.authVersion })
    .withCsrfToken()
    .json({ fullName: 'Developer sin privilegios', roleId: owner.id })
  assert.equal(adminAttempt.status(), 403)
  assert.equal(profileAttempt.status(), 200)
  await user.refresh()
  const developerRole = await Role.findByOrFail('slug', 'developer')
  assert.equal(user.roleId, developerRole.id)
})

test('stale session version is treated as expired', async ({ client, assert }) => {
  const user = await developer()
  const response = await client
    .get('/api/v1/auth/me')
    .loginAs(user)
    .withSession({ authVersion: user.authVersion - 1 })
  assert.equal(response.status(), 401)
  assert.equal(response.body().error.code, 'SESSION_EXPIRED')
})
