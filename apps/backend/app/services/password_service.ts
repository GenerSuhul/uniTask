import { randomBytes, createHash } from 'node:crypto'
import nodemailer from 'nodemailer'
import db from '@adonisjs/lucid/services/db'
import hash from '@adonisjs/core/services/hash'
import User from '#models/user'
import env from '#start/env'
import { Exception } from '@adonisjs/core/exceptions'
const digest = (token: string) => createHash('sha256').update(token).digest('hex')
export default class PasswordService {
  async request(email: string) {
    const user = await User.findBy('email', email)
    if (!user?.active) return
    const token = randomBytes(32).toString('hex')
    await db.transaction(async (trx) => {
      await trx.from('password_reset_tokens').where('user_id', user.id).delete()
      await trx.table('password_reset_tokens').insert({
        user_id: user.id,
        token_hash: digest(token),
        expires_at: new Date(Date.now() + 30 * 60_000),
        created_at: new Date(),
      })
    })
    const smtp = nodemailer.createTransport({
      host: env.get('SMTP_HOST'),
      port: env.get('SMTP_PORT'),
      secure: env.get('SMTP_SECURE') ?? false,
      ...(env.get('SMTP_USER')
        ? { auth: { user: env.get('SMTP_USER'), pass: env.get('SMTP_PASSWORD')?.release() } }
        : {}),
    })
    await smtp.sendMail({
      from: env.get('MAIL_FROM'),
      to: user.email,
      subject: 'Restablece tu contraseña de uniTask',
      text: `Solicitaste restablecer tu contraseña. Este enlace vence en 30 minutos y solo se puede utilizar una vez:\n${env.get('FRONTEND_URL')}/reset-password?token=${token}\nSi no fuiste tú, ignora este mensaje.`,
    })
  }
  async reset(token: string, password: string) {
    await db.transaction(async (trx) => {
      const row = await trx
        .from('password_reset_tokens')
        .where('token_hash', digest(token))
        .whereNull('used_at')
        .where('expires_at', '>', new Date())
        .forUpdate()
        .first()
      if (!row)
        throw new Exception('Invalid reset token', { status: 400, code: 'INVALID_RESET_TOKEN' })
      const user = await User.query({ client: trx })
        .where('id', row.user_id)
        .forUpdate()
        .firstOrFail()
      if (!user.active) throw new Exception('Inactive user', { status: 400 })
      user.password = password
      user.authVersion += 1
      await user.save()
      await trx
        .from('password_reset_tokens')
        .where('user_id', user.id)
        .update({ used_at: new Date() })
    })
  }
  async change(user: User, currentPassword: string, password: string) {
    if (!(await hash.verify(user.password, currentPassword)))
      throw new Exception('Invalid password', { status: 401 })
    await db.transaction(async (trx) => {
      const locked = await User.query({ client: trx })
        .where('id', user.id)
        .forUpdate()
        .firstOrFail()
      if (locked.password !== user.password)
        throw new Exception('Concurrent password change', { status: 409 })
      locked.password = password
      locked.authVersion += 1
      await locked.save()
      await trx.from('password_reset_tokens').where('user_id', user.id).delete()
    })
  }
}
