import nodemailer from 'nodemailer'
import type { Transporter } from 'nodemailer'
import env from '#start/env'
import Notification from '#models/notification'
import type User from '#models/user'

let shared: Transporter | null = null
function getTransport(): Transporter {
  if (shared) return shared
  shared = nodemailer.createTransport({
    host: env.get('SMTP_HOST'),
    port: env.get('SMTP_PORT'),
    secure: env.get('SMTP_SECURE') ?? false,
    ...(env.get('SMTP_USER')
      ? { auth: { user: env.get('SMTP_USER'), pass: env.get('SMTP_PASSWORD')?.release() } }
      : {}),
  })
  return shared
}

const STATUS_ES: Record<string, string> = {
  por_hacer: 'Por hacer',
  en_proceso: 'En proceso',
  rechazado: 'Rechazado',
  finalizado: 'Finalizado',
}

export default class NotificationService {
  private transport = getTransport()

  async assigned(
    recipient: Pick<User, 'id' | 'email'>,
    actorName: string,
    ticket: { title: string; id: number },
    eventId: number
  ) {
    const text = `Hola.\n\nTe han asignado el ticket #${ticket.id}: "${ticket.title}"\n\nPuedes verlo en tu espacio de uniTask.\n\nAtentamente,\nUniTask · ${actorName}`
    const subject = `Asignación de ticket #${ticket.id}`
    const created = await this.persist(
      recipient.id,
      ticket.id,
      'ticket_assigned',
      subject,
      `${actorName} te asignó “${ticket.title}”.`,
      `history:${eventId}:assigned:${recipient.id}`
    )
    if (!created) return
    await this.send(recipient.email, subject, text)
  }

  async statusChanged(
    recipient: Pick<User, 'id' | 'email'>,
    actorName: string,
    ticket: { title: string; id: number },
    from: string,
    to: string,
    comment: string | null | undefined,
    eventId: number
  ) {
    const lines = [
      `Hola.`,
      ``,
      `El ticket #${ticket.id}: "${ticket.title}" cambió de estado:`,
      ``,
      `${STATUS_ES[from] ?? from} → ${STATUS_ES[to] ?? to}`,
      ...(comment ? [`\nComentario:\n${comment}\n`] : ['']),
      ``,
      `Atentamente,`,
      `UniTask · ${actorName}`,
    ]
    const subject = `Estado del ticket #${ticket.id}`
    const created = await this.persist(
      recipient.id,
      ticket.id,
      'ticket_status',
      subject,
      `${actorName}: ${STATUS_ES[from] ?? from} → ${STATUS_ES[to] ?? to} en “${ticket.title}”.`,
      `history:${eventId}:status:${recipient.id}`
    )
    if (!created) return
    await this.send(recipient.email, subject, lines.join('\n'))
  }

  async updated(
    recipient: Pick<User, 'id' | 'email'>,
    actorName: string,
    ticket: { title: string; id: number },
    changes: string[],
    eventId: number
  ) {
    const lines = [
      `Hola.`,
      ``,
      `El ticket #${ticket.id}: "${ticket.title}" fue actualizado:`,
      ``,
      ...changes.map((c) => `- ${c}`),
      ``,
      `Atentamente,`,
      `UniTask · ${actorName}`,
    ]
    const subject = `Actualización del ticket #${ticket.id}`
    const created = await this.persist(
      recipient.id,
      ticket.id,
      'ticket_updated',
      subject,
      `${actorName} actualizó ${changes.join(', ')} en “${ticket.title}”.`,
      `history:${eventId}:updated:${recipient.id}`
    )
    if (!created) return
    await this.send(recipient.email, subject, lines.join('\n'))
  }

  /**
   * Aviso de ciclo de sprint (inicio, cierre y retorno al backlog). Reutiliza el
   * dedupe de las notificaciones de ticket para que un reintento no duplique.
   */
  async sprintEvent(
    recipient: Pick<User, 'id' | 'email'>,
    subject: string,
    message: string,
    dedupeKey: string,
    ticketId: number | null = null
  ) {
    const created = await this.persist(
      recipient.id,
      ticketId,
      'sprint_event',
      subject,
      message,
      dedupeKey
    )
    if (!created) return
    await this.send(recipient.email, subject, `Hola.\n\n${message}\n\nAtentamente,\nUniTask`)
  }

  private async persist(
    userId: number,
    ticketId: number | null,
    type: 'ticket_assigned' | 'ticket_status' | 'ticket_updated' | 'sprint_event',
    title: string,
    message: string,
    dedupeKey: string
  ) {
    if (await Notification.findBy('dedupeKey', dedupeKey)) return false
    try {
      await Notification.create({ userId, ticketId, type, title, message, dedupeKey, readAt: null })
      return true
    } catch (error) {
      if ((error as { code?: string }).code === 'ER_DUP_ENTRY') return false
      throw error
    }
  }

  private async send(to: string, subject: string, text: string) {
    await this.transport.sendMail({ from: env.get('MAIL_FROM'), to, subject, text })
  }
}
