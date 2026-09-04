import vine from '@vinejs/vine'
export const ticketStoreValidator = vine.compile(
  vine.object({
    title: vine.string().trim().minLength(3).maxLength(200),
    description: vine.string().trim().maxLength(4000).optional(),
    category: vine.enum(['tarea', 'mejora', 'error'] as const),
    priority: vine.enum(['baja', 'media', 'alta'] as const),
    assigneeId: vine.number().positive().withoutDecimals().nullable().optional(),
  })
)
export const ticketUpdateValidator = vine.compile(
  vine.object({
    title: vine.string().trim().minLength(3).maxLength(200).optional(),
    description: vine.string().trim().maxLength(4000).nullable().optional(),
    category: vine.enum(['tarea', 'mejora', 'error'] as const).optional(),
    priority: vine.enum(['baja', 'media', 'alta'] as const).optional(),
    assigneeId: vine.number().positive().withoutDecimals().nullable().optional(),
  })
)
export const ticketStatusValidator = vine.compile(
  vine.object({
    status: vine.enum(['por_hacer', 'en_proceso', 'rechazado', 'finalizado'] as const),
    comment: vine.string().trim().maxLength(2000).optional(),
  })
)
export const ticketAssigneeValidator = vine.compile(
  vine.object({
    assigneeId: vine.number().positive().withoutDecimals().nullable(),
  })
)
export const ticketListValidator = vine.compile(
  vine.object({
    page: vine.number().positive().withoutDecimals().optional(),
    search: vine.string().trim().maxLength(100).optional(),
    status: vine.enum(['por_hacer', 'en_proceso', 'rechazado', 'finalizado'] as const).optional(),
    priority: vine.enum(['baja', 'media', 'alta'] as const).optional(),
    category: vine.enum(['tarea', 'mejora', 'error'] as const).optional(),
    assigneeId: vine.number().positive().withoutDecimals().optional(),
    sort: vine
      .string()
      .trim()
      .in(['created_at_desc', 'created_at_asc', 'priority_desc', 'priority_asc', 'title_asc'])
      .optional(),
  })
)
export const commentStoreValidator = vine.compile(
  vine.object({
    content: vine.string().trim().minLength(1).maxLength(4000),
  })
)
