import { BaseSeeder } from '@adonisjs/lucid/seeders'
import Ticket from '#models/ticket'
import User from '#models/user'
export default class extends BaseSeeder {
  static environment = ['development', 'test']
  async run() {
    const creator = await User.query().where('active', true).orderBy('id', 'asc').first()
    const developer = await User.query()
      .where('active', true)
      .whereHas('role', (q) => q.where('slug', 'developer'))
      .orderBy('id', 'asc')
      .first()
    if (!creator) return
    const samples = [
      {
        title: 'Configurar entorno de desarrollo',
        description: 'Documentar la instalación de Node, npm y las variables de entorno.',
        category: 'tarea' as const,
        priority: 'alta' as const,
      },
      {
        title: 'Mejorar el menú lateral',
        description: 'Agrupar la navegación de tickets y sprints para un acceso más rápido.',
        category: 'mejora' as const,
        priority: 'media' as const,
      },
      {
        title: 'Error al iniciar sesión',
        description:
          'El flujo de recuperación de contraseña no entrega el correo en algunos casos.',
        category: 'error' as const,
        priority: 'alta' as const,
      },
      {
        title: 'Revisar el contrato REST de tickets',
        description: 'Ajustar los verbos y el formato de errores con el equipo.',
        category: 'tarea' as const,
        priority: 'media' as const,
      },
    ]
    for (const s of samples) {
      const exists = await Ticket.query().where('title', s.title).first()
      if (exists) continue
      await Ticket.create({
        ...s,
        status: 'por_hacer',
        creatorId: creator.id,
        assigneeId: developer?.id ?? null,
        sprintId: null,
      })
    }
  }
}
