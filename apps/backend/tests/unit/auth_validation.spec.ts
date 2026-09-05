import { test } from '@japa/runner'
import { loginValidator, resetValidator, userCreateValidator } from '#validators/auth'

test('login validates and normalizes email', async ({ assert }) => {
  const data = await loginValidator.validate({
    email: ' GENER@UNITASK.LOCAL ',
    password: 'example-password',
  })
  assert.equal(data.email, 'gener@unitask.local')
})
test('user creation rejects weak passwords', async ({ assert }) => {
  await assert.rejects(() =>
    userCreateValidator.validate({
      fullName: 'Example User',
      email: 'user@example.test',
      password: 'short',
      roleId: 3,
    })
  )
})
test('user creation rejects invalid roles', async ({ assert }) => {
  await assert.rejects(() =>
    userCreateValidator.validate({
      fullName: 'Example User',
      email: 'user@example.test',
      password: 'strong-test-password',
      roleId: -1,
    })
  )
})
test('reset requires a complete token', async ({ assert }) => {
  await assert.rejects(() =>
    resetValidator.validate({ token: 'partial', password: 'strong-test-password' })
  )
})
