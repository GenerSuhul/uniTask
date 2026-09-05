# Convenciones HTTP y JSON — UT-03

Propuesta de I3 (@EgarciaR04) para acordar con I1 (@GenerSuhul) y I2. Estado: **propuesta, no implementada**. Rige para todos los módulos: quien implemente auth, tickets o sprints se ajusta a este documento o pide cambiarlo aquí primero.

Complementos: [contrato de endpoints](rest-contract.md) y [matriz de permisos](permissions-matrix.md).

## 1. Base y versionado

- Prefijo único: `/api/v1`. Un cambio incompatible abre `/api/v2`; no se rompe `v1` en caliente.
- El frontend nunca arma rutas a mano: usa la URL base de configuración (`API_BASE_URL`) definida en UT-04.
- Sólo HTTPS fuera de desarrollo local.

## 2. Formato

- Petición y respuesta en JSON UTF-8, `Content-Type: application/json`.
- Claves en `snake_case`. Angular mapea a sus modelos; no se negocian dos estilos.
- Fechas y horas: ISO 8601 en **UTC** con sufijo `Z` (`2026-09-04T18:30:00Z`). El servidor asigna las fechas de negocio; el cliente no las envía.
- Identificadores: enteros positivos. Nunca se confía en un `id` del cliente para decidir permisos.
- Booleanos reales (`true`/`false`), no `"1"`/`"0"`.
- Campos ausentes se omiten o van `null`; no se usan cadenas vacías como nulo.

## 3. Envoltura de respuesta

Recurso único:

    { "data": { "id": 12, "...": "..." } }

Colección paginada:

    {
      "data": [ { "id": 12 } ],
      "meta": { "page": 1, "per_page": 20, "total": 87, "last_page": 5 }
    }

Error:

    {
      "error": {
        "code": "VALIDATION_FAILED",
        "message": "La solicitud no es válida.",
        "details": [
          { "field": "title", "rule": "required", "message": "El título es obligatorio." }
        ]
      }
    }

`details` sólo aparece en errores de validación y conflicto. `message` está en español y es apto para mostrar al usuario; nunca contiene stack trace, SQL ni nombres internos.

## 4. Verbos

| Verbo | Uso acordado | Cuerpo | Idempotente |
|---|---|---|---|
| GET | Leer recurso o colección | No | Sí |
| POST | Crear recurso o ejecutar una acción de dominio sobre un subrecurso | Sí | No |
| PUT | Reemplazar el estado editable completo de un recurso | Sí | Sí |
| DELETE | Retirar un recurso según la política de borrado | No | Sí |

`PATCH` **no** se usa en la v1. Los criterios del docente exigen GET, POST, PUT y DELETE explícitos y PATCH no los sustituye. Las actualizaciones parciales de dominio se modelan como subrecursos con `PUT` (`PUT /tickets/:id/status`), lo que además permite validar la transición y registrar historial.

Regla para `PUT` de recurso completo: el cuerpo trae **todos** los campos editables. Un campo omitido es un error de validación, no una orden de dejarlo igual. Así se evita el borrado accidental por payload incompleto.

## 5. Códigos HTTP

| Código | Cuándo |
|---|---|
| 200 | GET correcto; PUT que devuelve el recurso actualizado |
| 201 | POST que creó un recurso; incluye cabecera `Location` |
| 202 | Aceptado sin confirmar efecto observable (sólo `POST /auth/forgot-password`) |
| 204 | DELETE correcto y acciones sin cuerpo de respuesta |
| 400 | JSON malformado o parámetro de consulta inutilizable |
| 401 | Sin sesión, sesión expirada o credenciales inválidas |
| 403 | Autenticado pero sin permiso sobre ese recurso |
| 404 | No existe, o existe y el solicitante no debe saber que existe |
| 409 | Conflicto de estado: transición no permitida, doble cierre, duplicado activo |
| 422 | El cuerpo es JSON válido pero falla la validación de campos |
| 429 | Límite de intentos (login y recuperación de contraseña) |
| 500 | Error no controlado; se registra en servidor y se devuelve mensaje genérico |

Distinción 401 vs 403: 401 significa "no sé quién eres"; 403 significa "sé quién eres y no puedes". Nunca se responde 403 a una sesión ausente.

Distinción 403 vs 404: si revelar la existencia del recurso filtra información (por ejemplo un sprint de otro equipo), se responde 404. Está registrado por recurso en la [matriz de permisos](permissions-matrix.md).

Distinción 409 vs 422: 422 es "este campo está mal escrito"; 409 es "los campos son correctos pero el estado actual no admite esta operación".

## 6. Catálogo de códigos de error

| `error.code` | HTTP | Significado |
|---|---|---|
| `BAD_REQUEST` | 400 | Cuerpo o parámetros ilegibles |
| `UNAUTHENTICATED` | 401 | Falta sesión o token inválido |
| `SESSION_EXPIRED` | 401 | Token vencido; el cliente debe reautenticar |
| `INVALID_CREDENTIALS` | 401 | Usuario o contraseña incorrectos (mensaje genérico, sin decir cuál) |
| `FORBIDDEN` | 403 | Rol o pertenencia insuficiente |
| `NOT_FOUND` | 404 | Recurso inexistente o no visible |
| `CONFLICT` | 409 | Conflicto genérico de estado |
| `INVALID_TRANSITION` | 409 | Transición de estado no permitida |
| `ALREADY_CLOSED` | 409 | Sprint ya finalizado (doble cierre) |
| `DUPLICATE_MEMBER` | 409 | El usuario ya participa activamente en el sprint |
| `TICKET_ALREADY_IN_SPRINT` | 409 | El ticket ya tiene participación activa en otro sprint |
| `VALIDATION_FAILED` | 422 | Uno o más campos inválidos; ver `details` |
| `RATE_LIMITED` | 429 | Demasiados intentos |
| `INTERNAL_ERROR` | 500 | Fallo no controlado |

El cliente decide comportamiento por `code`, nunca por el texto de `message`.

## 7. Paginación, filtros y orden

- Paginación por página: `?page=1&per_page=20`. `per_page` por defecto 20, máximo 100; un valor mayor se recorta a 100 y no es un error.
- Orden: `?sort=campo` ascendente, `?sort=-campo` descendente. Cada endpoint declara los campos ordenables permitidos; uno no permitido devuelve 422.
- Búsqueda de texto libre: `?q=` sobre los campos que cada endpoint declare.
- Filtros múltiples por lista separada por comas: `?status=por_hacer,en_proceso`.
- Los filtros se combinan con AND. Un valor de enumerado desconocido devuelve 422, no una lista vacía silenciosa.
- Toda colección va paginada, incluidas las del tablero. No hay endpoints que devuelvan "todo" sin límite.

## 8. Sesión

Propuesta a ratificar por I1, dueño de autenticación (UT-05):

- **Token opaco tipo Bearer** emitido en `POST /auth/login` y enviado como `Authorization: Bearer <token>`.
- Motivo: el frontend vive en Static Web Apps y la API en App Service, es decir dominios distintos. Una cookie de sesión exigiría `SameSite=None; Secure` y protección CSRF adicional; el token evita el vector CSRF y simplifica CORS.
- Vencimiento propuesto: 8 horas de inactividad. Al vencer, la API responde 401 `SESSION_EXPIRED` y Angular redirige a la pantalla de acceso sin perder los datos escritos en el formulario.
- `POST /auth/logout` invalida el token en servidor; no basta con borrarlo del cliente.
- El token se guarda en memoria del servicio de Angular, no en `localStorage`, para reducir exposición a XSS. Sesión no persistente entre recargas es un compromiso aceptado y documentado.
- El backend nunca acepta rol, `user_id` ni permisos enviados por el cliente: los deriva del token.

## 9. CORS

- Origen permitido: sólo la URL del frontend, por entorno. No se usa `*` en ningún entorno con datos.
- Métodos: `GET, POST, PUT, DELETE, OPTIONS`. Cabeceras: `Authorization, Content-Type`.
- `credentials` no se habilita mientras la sesión sea por token.
- La configuración vive en variables de entorno; la lista de orígenes no se versiona con valores de producción.

## 10. Concurrencia

- Los recursos con estado (`ticket`, `sprint`) exponen `updated_at`. Un `PUT` puede enviar `If-Unmodified-Since` con ese valor; si el recurso cambió, la API responde 409 `CONFLICT` y el cliente recarga antes de reintentar.
- Implementarlo es opcional en v1 pero el campo `updated_at` es obligatorio en todas las respuestas, para no cambiar el contrato después.
- Las operaciones que tocan varias tablas (cambio de estado con historial, cierre de sprint con retorno al backlog) se ejecutan en una sola transacción. Si falla una parte, no se persiste ninguna.

## 11. Política de borrado

Acordada aquí porque afecta a los tres módulos y a la trazabilidad exigida por el plan.

| Recurso | DELETE hace | Efecto visible |
|---|---|---|
| Usuario | Desactivación lógica (`deleted_at`) | Deja de poder iniciar sesión y de ser asignable; sigue apareciendo como autor en historial y comentarios |
| Ticket | Desactivación lógica (`deleted_at`) | Sale de listados y backlog; su historial y participaciones se conservan |
| Comentario | Desactivación lógica (`deleted_at`) | Se muestra como "comentario eliminado" con autor y fecha; el texto deja de servirse |
| Sprint | Borrado real, sólo si `estado = creado` y no tiene tickets ni miembros vinculados | Desaparece |
| Participación ticket-sprint | Cierre lógico (`left_at`) mediante `DELETE /sprints/:id/tickets/:ticketId` | El ticket vuelve al backlog; la participación previa queda en el historial |
| Historial de estados | No se expone DELETE ni PUT | Inmutable por contrato |

Ningún `DELETE` de la v1 destruye trazabilidad. Un recurso desactivado responde 404 en lectura por id salvo para quien tenga permiso de auditoría, y no puede recibir escrituras.

## 12. Límites de tasa

Sólo en superficie de autenticación, para no estorbar la demostración:

- `POST /auth/login`: 10 intentos por IP cada 15 minutos.
- `POST /auth/forgot-password`: 5 por IP cada 15 minutos.

Al superarlos: 429 `RATE_LIMITED` con cabecera `Retry-After` en segundos.

## 13. Salud

`GET /health` (sin `/api/v1`, sin autenticación) devuelve 200 con `{ "status": "ok", "version": "..." }` cuando la API responde y la conexión a MySQL está viva. Lo consume el chequeo de App Service descrito en [el plan Azure](../../infra/azure/deployment-plan.md).
