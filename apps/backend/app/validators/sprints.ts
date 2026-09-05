import vine from '@vinejs/vine'

const name = vine.string().trim().minLength(3).maxLength(120)
const goal = vine.string().trim().maxLength(500).nullable().optional()
const sprintRole = vine.enum(['product_owner', 'scrum_master', 'developer'] as const)

export const sprintStoreValidator = vine.compile(
  vine.object({
    name,
    goal,
    plannedStartDate: vine
      .date({ formats: ['YYYY-MM-DD'] })
      .nullable()
      .optional(),
    plannedEndDate: vine
      .date({ formats: ['YYYY-MM-DD'] })
      .nullable()
      .optional(),
  })
)

export const sprintUpdateValidator = sprintStoreValidator

export const sprintStatusValidator = vine.compile(
  vine.object({
    status: vine.enum(['en_proceso', 'finalizado'] as const),
  })
)

export const sprintMemberValidator = vine.compile(
  vine.object({
    userId: vine.number().positive().withoutDecimals(),
    sprintRole,
  })
)

export const sprintMemberRoleValidator = vine.compile(vine.object({ sprintRole }))

export const sprintTicketsValidator = vine.compile(
  vine.object({
    ticketIds: vine.array(vine.number().positive().withoutDecimals()).minLength(1).maxLength(50),
  })
)

export const sprintListValidator = vine.compile(
  vine.object({
    page: vine.number().positive().withoutDecimals().optional(),
    search: vine.string().trim().maxLength(100).optional(),
    status: vine.enum(['creado', 'en_proceso', 'finalizado'] as const).optional(),
    participantId: vine.number().positive().withoutDecimals().optional(),
    sort: vine
      .string()
      .trim()
      .in(['created_at_desc', 'created_at_asc', 'start_asc', 'start_desc', 'name_asc'])
      .optional(),
  })
)

export const backlogListValidator = vine.compile(
  vine.object({
    page: vine.number().positive().withoutDecimals().optional(),
    search: vine.string().trim().maxLength(100).optional(),
    origin: vine.enum(['pendiente', 'devuelto'] as const).optional(),
    priority: vine.enum(['baja', 'media', 'alta'] as const).optional(),
    category: vine.enum(['tarea', 'mejora', 'error'] as const).optional(),
    assigneeId: vine.number().positive().withoutDecimals().optional(),
    sort: vine
      .string()
      .trim()
      .in(['created_at_desc', 'created_at_asc', 'priority_desc', 'priority_asc'])
      .optional(),
  })
)

export const sprintTicketListValidator = vine.compile(
  vine.object({
    page: vine.number().positive().withoutDecimals().optional(),
    search: vine.string().trim().maxLength(100).optional(),
    status: vine.enum(['por_hacer', 'en_proceso', 'rechazado', 'finalizado'] as const).optional(),
    priority: vine.enum(['baja', 'media', 'alta'] as const).optional(),
    assigneeId: vine.number().positive().withoutDecimals().optional(),
  })
)

export const dashboardValidator = vine.compile(
  vine.object({
    sprintId: vine.number().positive().withoutDecimals().optional(),
  })
)
