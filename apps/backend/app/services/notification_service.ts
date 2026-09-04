import nodemailer from 'nodemailer'
import type { Transporter } from 'nodemailer'
import env from '#start/env'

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

  async assigned(email: string, actorName: string, ticket: { title: string; id: number }) {
    const text = `Hola.\n\nTe han asignado el ticket #${ticket.id}: "${ticket.title}"\n\nPuedes verlo en tu espacio de uniTask.\n\nAtentamente,\nUniTask · ${actorName}`
    await this.send(email, `Asignación de ticket #${ticket.id}`, text)
  }

  async statusChanged(
    recipientEmail: string,
    actorName: string,
    ticket: { title: string; id: number },
    from: string,
    to: string,
    comment?: string | null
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
    await this.send(recipientEmail, `Estado del ticket #${ticket.id}`, lines.join('\n'))
  }

  async updated(
    recipientEmail: string,
    actorName: string,
    ticket: { title: string; id: number },
    changes: string[]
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
    await this.send(recipientEmail, `Actualización del ticket #${ticket.id}`, lines.join('\n'))
  }

  private async send(to: string, subject: string, text: string) {
    await this.transport.sendMail({ from: env.get('MAIL_FROM'), to, subject, text })
  }
}
