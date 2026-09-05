import vine from '@vinejs/vine'

export const teamValidator = vine.compile(
  vine.object({
    name: vine.string().trim().minLength(3).maxLength(120),
    goal: vine.string().trim().maxLength(500).nullable().optional(),
  })
)

export const teamMemberValidator = vine.compile(
  vine.object({ userId: vine.number().positive().withoutDecimals() })
)
