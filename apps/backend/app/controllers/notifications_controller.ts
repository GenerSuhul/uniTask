import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import Notification from '#models/notification'

export default class NotificationsController {
  async index({ auth }: HttpContext) {
    const query = Notification.query().where('user_id', auth.user!.id).orderBy('created_at', 'desc')
    const [items, unread] = await Promise.all([
      query.clone().limit(30),
      query.clone().whereNull('read_at').count('* as total'),
    ])
    return { data: items.map((item) => item.serialize()), unread: Number(unread[0].$extras.total) }
  }

  async markRead({ params, auth }: HttpContext) {
    const notification = await Notification.query()
      .where('id', params.id)
      .where('user_id', auth.user!.id)
      .firstOrFail()
    if (!notification.readAt) {
      notification.readAt = DateTime.utc()
      await notification.save()
    }
    return { data: notification.serialize() }
  }

  async markAllRead({ auth }: HttpContext) {
    await Notification.query()
      .where('user_id', auth.user!.id)
      .whereNull('read_at')
      .update({ read_at: DateTime.utc().toSQL() })
    return { message: 'Notificaciones marcadas como leídas.' }
  }
}
