import vine from '@vinejs/vine'
const password = () => vine.string().minLength(12).maxLength(128)
export const loginValidator = vine.compile(
  vine.object({
    email: vine.string().trim().email().normalizeEmail().maxLength(254),
    password: vine.string().minLength(1).maxLength(128),
  })
)
export const forgotValidator = vine.compile(
  vine.object({ email: vine.string().trim().email().normalizeEmail().maxLength(254) })
)
export const resetValidator = vine.compile(
  vine.object({ token: vine.string().fixedLength(64), password: password() })
)
export const changeValidator = vine.compile(
  vine.object({ currentPassword: vine.string().maxLength(128), password: password() })
)
export const profileValidator = vine.compile(
  vine.object({ fullName: vine.string().trim().minLength(3).maxLength(150) })
)
export const userCreateValidator = vine.compile(
  vine.object({
    fullName: vine.string().trim().minLength(3).maxLength(150),
    email: vine.string().trim().email().normalizeEmail().maxLength(254),
    password: password(),
    roleId: vine.number().positive().withoutDecimals(),
  })
)
export const userUpdateValidator = vine.compile(
  vine.object({
    fullName: vine.string().trim().minLength(3).maxLength(150),
    email: vine.string().trim().email().normalizeEmail().maxLength(254),
    roleId: vine.number().positive().withoutDecimals(),
    active: vine.boolean(),
  })
)
export const listValidator = vine.compile(
  vine.object({
    page: vine.number().positive().withoutDecimals().optional(),
    search: vine.string().trim().maxLength(100).optional(),
  })
)
