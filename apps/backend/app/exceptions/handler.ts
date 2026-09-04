import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'
export default class HttpExceptionHandler extends ExceptionHandler {
  protected debug = false
  async handle(error: unknown, ctx: HttpContext) {
    const e = error as { status?: number; code?: string; messages?: unknown }
    let status = e.status ?? 500
    if (e.code === 'E_INVALID_CREDENTIALS') status = 401
    if (e.code === 'ER_DUP_ENTRY') status = 409
    if (status < 400 || status > 599) status = 500
    const messages: Record<number, string> = {
      400: 'La solicitud no es válida.',
      401: 'Credenciales incorrectas o sesión no válida.',
      403: 'No tienes permiso o la protección de la solicitud no es válida.',
      404: 'No encontramos el recurso solicitado.',
      409: 'El registro ya existe o fue modificado.',
      422: 'Revisa los datos del formulario.',
      429: 'Demasiados intentos. Intenta más tarde.',
      500: 'Ocurrió un error interno. Intenta nuevamente.',
    }
    return ctx.response.status(status).send({
      error: {
        code: status === 500 ? 'INTERNAL_ERROR' : (e.code ?? 'REQUEST_ERROR'),
        message: messages[status] ?? messages[500],
        ...(status === 422 ? { fields: e.messages } : {}),
      },
    })
  }
}
