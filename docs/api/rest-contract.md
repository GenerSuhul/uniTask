# Contrato de endpoints — UT-03

Propuesta de I3 (@EgarciaR04). Estado: **acordado en documento, no implementado**. Base `/api/v1`. Reglas transversales en [convenciones](conventions.md); permisos en [matriz de permisos](permissions-matrix.md).

Cada fila indica el dueño de la implementación: I1 @GenerSuhul (auth, usuarios), I2 (tickets, comentarios, historial), I3 @EgarciaR04 (sprints, backlog, dashboard).

## Índice de rutas

| Verbo | Ruta | Dueño | Descripción |
|---|---|---|---|
| POST | `/auth/login` | I1 | Iniciar sesión |
| POST | `/auth/logout` | I1 | Cerrar sesión |
| GET | `/auth/me` | I1 | Usuario de la sesión actual |
| POST | `/auth/forgot-password` | I1 | Solicitar enlace de recuperación |
| POST | `/auth/reset-password` | I1 | Restablecer con token |
| PUT | `/auth/password` | I1 | Cambiar contraseña autenticado |
| GET | `/roles` | I1 | Catálogo de roles |
| GET | `/users` | I1 | Listar usuarios |
| POST | `/users` | I1 | Crear usuario |
| GET | `/users/:id` | I1 | Detalle de usuario |
| PUT | `/users/:id` | I1 | Actualizar usuario |
| DELETE | `/users/:id` | I1 | Desactivar usuario |
| GET | `/tickets` | I2 | Listar tickets |
| POST | `/tickets` | I2 | Crear ticket |
| GET | `/tickets/:id` | I2 | Detalle de ticket |
| PUT | `/tickets/:id` | I2 | Actualizar ticket |
| DELETE | `/tickets/:id` | I2 | Desactivar ticket |
| PUT | `/tickets/:id/assignee` | I2 | Asignar o reasignar responsable |
| PUT | `/tickets/:id/status` | I2 | Cambiar estado con comentario |
| GET | `/tickets/:id/comments` | I2 | Listar comentarios |
| POST | `/tickets/:id/comments` | I2 | Comentar |
| PUT | `/tickets/:id/comments/:commentId` | I2 | Editar comentario propio |
| DELETE | `/tickets/:id/comments/:commentId` | I2 | Eliminar comentario |
| GET | `/tickets/:id/history` | I2 | Historial inmutable |
| GET | `/tickets/:id/sprints` | I3 | Participaciones de sprint del ticket |
| GET | `/backlog` | I3 | Backlog de pendientes y devueltos |
| GET | `/sprints` | I3 | Listar sprints |
| POST | `/sprints` | I3 | Crear sprint |
| GET | `/sprints/:id` | I3 | Detalle de sprint |
| PUT | `/sprints/:id` | I3 | Actualizar sprint |
| DELETE | `/sprints/:id` | I3 | Eliminar sprint en borrador |
| PUT | `/sprints/:id/status` | I3 | Iniciar o cerrar sprint |
| GET | `/sprints/:id/members` | I3 | Participantes |
| POST | `/sprints/:id/members` | I3 | Agregar participante |
| PUT | `/sprints/:id/members/:userId` | I3 | Cambiar rol del participante |
| DELETE | `/sprints/:id/members/:userId` | I3 | Retirar participante |
| GET | `/sprints/:id/tickets` | I3 | Tickets del sprint |
| POST | `/sprints/:id/tickets` | I3 | Vincular tickets desde el backlog |
| DELETE | `/sprints/:id/tickets/:ticketId` | I3 | Devolver ticket al backlog |
| GET | `/sprints/:id/board` | I3 | Tablero agrupado por estado |
| GET | `/sprints/:id/summary` | I3 | Resumen del sprint |
| GET | `/dashboard` | I3 | Indicadores generales |
| GET | `/health` | I1 | Salud del servicio (fuera de `/api/v1`) |

Los cuatro verbos exigidos aparecen sobre recursos reales: GET en todos los módulos, POST en `/tickets` y `/sprints`, PUT en `/tickets/:id` y `/sprints/:id`, DELETE en `/tickets/:id` y `/sprints/:id/tickets/:ticketId`.

## Enumerados

| Enumerado | Valores |
|---|---|
| `role` | `product_owner`, `scrum_master`, `developer` |
| `sprint_role` | `product_owner`, `scrum_master`, `developer` |
| `ticket_status` | `por_hacer`, `en_proceso`, `rechazado`, `finalizado` |
| `ticket_priority` | `baja`, `media`, `alta` |
| `ticket_category` | `tarea`, `mejora`, `error` |
| `sprint_status` | `creado`, `en_proceso`, `finalizado` |

Los valores viajan en ese formato exacto. La etiqueta en español visible ("Por hacer") la resuelve Angular; el backend no envía texto de presentación.

## Representaciones

### Usuario

    {
      "id": 7,
      "name": "Erik García",
      "email": "erik@ejemplo.edu.gt",
      "role": "developer",
      "is_active": true,
      "created_at": "2026-09-01T14:02:00Z",
      "updated_at": "2026-09-03T09:15:00Z"
    }

Nunca se serializa el hash de contraseña ni el token de recuperación.

### Ticket

    {
      "id": 41,
      "code": "UT-41",
      "title": "Corregir cálculo de avance",
      "description": "El porcentaje no considera tickets rechazados.",
      "category": "error",
      "priority": "alta",
      "status": "en_proceso",
      "reporter": { "id": 3, "name": "Gener Suhul" },
      "assignee": { "id": 7, "name": "Erik García" },
      "current_sprint": { "id": 2, "name": "Sprint 2", "status": "en_proceso" },
      "returned_from_sprint": { "id": 1, "name": "Sprint 1" },
      "comments_count": 4,
      "created_at": "2026-09-02T10:00:00Z",
      "updated_at": "2026-09-04T11:30:00Z"
    }

`assignee`, `current_sprint` y `returned_from_sprint` son `null` cuando no aplican. `returned_from_sprint` es el último sprint del que el ticket volvió al backlog y es lo que la UI usa para explicar por qué está ahí.

### Sprint

    {
      "id": 2,
      "name": "Sprint 2",
      "goal": "Cerrar backlog de errores críticos",
      "status": "en_proceso",
      "planned_start_date": "2026-09-08",
      "planned_end_date": "2026-09-19",
      "started_at": "2026-09-08T13:00:00Z",
      "closed_at": null,
      "members_count": 5,
      "tickets_count": 12,
      "created_at": "2026-09-04T08:00:00Z",
      "updated_at": "2026-09-08T13:00:00Z"
    }

`planned_start_date` y `planned_end_date` son fechas planificadas y sí las edita el usuario. `started_at` y `closed_at` los fija el servidor al cambiar de estado y **no** son editables: no se puede simular un cierre editando fechas.

### Participación en sprint

    {
      "sprint_id": 1,
      "sprint_name": "Sprint 1",
      "sprint_status": "finalizado",
      "sprint_role": "developer",
      "joined_at": "2026-09-01T13:00:00Z",
      "left_at": "2026-09-05T17:00:00Z",
      "left_reason": "sprint_closed"
    }

`left_at` nulo significa participación activa. `left_reason` toma `sprint_closed`, `removed` o `null`.

### Entrada de historial

    {
      "id": 88,
      "ticket_id": 41,
      "actor": { "id": 7, "name": "Erik García" },
      "from_status": "por_hacer",
      "to_status": "en_proceso",
      "comment": "Empiezo con la reproducción del error.",
      "occurred_at": "2026-09-04T11:30:00Z"
    }

Sólo se crea, nunca se edita ni se borra. `from_status` es `null` en la entrada de creación del ticket.

## Autenticación — I1

### POST /auth/login

Cuerpo: `{ "email": "...", "password": "..." }`.

- 200 `{ "data": { "token": "...", "expires_at": "...", "user": { ...Usuario } } }`
- 401 `INVALID_CREDENTIALS` con el mismo mensaje para correo inexistente y contraseña incorrecta.
- 422 `VALIDATION_FAILED` si el correo no tiene formato válido o falta un campo.
- 429 `RATE_LIMITED`.

### POST /auth/logout

Requiere sesión. Invalida el token en servidor. 204. Repetirlo con un token ya invalidado devuelve 401.

### GET /auth/me

200 con el Usuario de la sesión más sus permisos efectivos:

    { "data": { "user": { ...Usuario }, "permissions": ["sprint.create", "ticket.assign"] } }

Angular usa `permissions` para ocultar controles. Ocultar no es autorizar: el servidor revalida siempre.

### POST /auth/forgot-password

Cuerpo `{ "email": "..." }`. Responde **202 sin cuerpo en todos los casos**, exista o no la cuenta. No enumera usuarios.

### POST /auth/reset-password

Cuerpo `{ "token": "...", "password": "...", "password_confirmation": "..." }`. 204 al restablecer; el token queda invalidado y las sesiones activas del usuario se cierran. 422 `VALIDATION_FAILED` si el token es inválido, vencido o ya usado — los tres con el mismo mensaje, para no distinguir casos.

### PUT /auth/password

Requiere sesión. Cuerpo `{ "current_password": "...", "password": "...", "password_confirmation": "..." }`. 204. 422 si la contraseña actual no coincide.

## Usuarios y roles — I1

### GET /roles

200 con la lista fija de roles y su etiqueta. No es paginado.

### GET /users

Filtros: `role`, `is_active`, `q` (nombre o correo). Orden permitido: `name`, `-name`, `created_at`, `-created_at`. Paginado.

### POST /users

Cuerpo: `name`, `email`, `role`, `password`. 201 con `Location: /api/v1/users/:id`. 422 si el correo ya existe.

### GET /users/:id

200. Un usuario desactivado responde 200 con `is_active: false` para quien administra usuarios; 404 para el resto.

### PUT /users/:id

Cuerpo completo: `name`, `email`, `role`. La contraseña no se cambia por aquí. 200 con el usuario actualizado. 403 si un usuario intenta cambiarse el rol a sí mismo — la elevación de privilegios propia está prohibida aunque el rol lo permita sobre terceros.

### DELETE /users/:id

Desactivación lógica. 204. 409 `CONFLICT` si el usuario es el único `product_owner` activo o si tiene participaciones activas en sprints en proceso; primero hay que retirarlo o reasignar.

## Tickets — I2

### GET /tickets

Filtros: `status`, `priority`, `category`, `assignee_id`, `reporter_id`, `sprint_id`, `has_sprint` (`true`/`false`), `q` (título y descripción). Orden: `created_at`, `-created_at`, `priority`, `-priority`, `updated_at`, `-updated_at`. Paginado.

### POST /tickets

Cuerpo: `title`, `description`, `category`, `priority`, `assignee_id` opcional. El estado inicial siempre es `por_hacer` y lo fija el servidor; enviarlo es 422. 201.

### GET /tickets/:id

200 con el Ticket. Incluye `assignee`, `current_sprint` e `returned_from_sprint`.

### PUT /tickets/:id

Cuerpo completo de campos editables: `title`, `description`, `category`, `priority`. **No** incluye `status` ni `assignee_id`: esos tienen sus propios subrecursos para poder validar transición y registrar historial. Enviarlos es 422.

### DELETE /tickets/:id

Desactivación lógica según la [política de borrado](conventions.md#11-política-de-borrado). 204. 409 si el ticket tiene participación activa en un sprint `en_proceso`: primero se devuelve al backlog. El historial se conserva íntegro.

### PUT /tickets/:id/assignee

Cuerpo `{ "assignee_id": 7 }` o `{ "assignee_id": null }` para desasignar. 200 con el ticket. 422 si el usuario no existe o está desactivado. 409 si el ticket está en un sprint y el usuario no participa en ese sprint.

Dispara el evento de correo `ticket.assigned`.

### PUT /tickets/:id/status

Cuerpo `{ "status": "en_proceso", "comment": "..." }`. El comentario es obligatorio y explica el cambio.

- 200 con el ticket actualizado.
- 409 `INVALID_TRANSITION` si la transición no está permitida.
- 422 si falta el comentario.

El cambio de estado y la entrada de historial se escriben en una sola transacción. El correo `ticket.status_changed` se envía **después** del commit, nunca dentro de la transacción.

Transiciones permitidas:

| Desde | Hacia |
|---|---|
| `por_hacer` | `en_proceso`, `rechazado` |
| `en_proceso` | `por_hacer`, `rechazado`, `finalizado` |
| `rechazado` | `por_hacer` |
| `finalizado` | ninguna por defecto |

Reapertura de un ticket finalizado: **decisión abierta**, propuesta de I3 en la [matriz de permisos](permissions-matrix.md#7-decisiones-abiertas). Mientras no se acuerde, `finalizado` es terminal y la API responde 409.

### Comentarios

`GET /tickets/:id/comments` paginado, orden `created_at` ascendente por defecto. `POST` con `{ "body": "..." }` devuelve 201; cuerpo vacío o sólo espacios es 422. `PUT /tickets/:id/comments/:commentId` reemplaza `body` y marca `edited_at`; sólo el autor. `DELETE` es lógico y conserva autor y fecha.

El backend almacena el texto sin interpretar y lo devuelve tal cual; Angular lo renderiza como texto plano, nunca como HTML.

### GET /tickets/:id/history

200, paginado, orden `occurred_at` descendente. Sin POST, PUT ni DELETE: el historial se escribe únicamente como efecto de las operaciones de dominio.

### GET /tickets/:id/sprints — I3

Participaciones históricas del ticket, más antigua primero. Es la evidencia de trazabilidad de UT-22: un ticket que pasó por el sprint A y volvió al B conserva ambas filas con sus `joined_at` y `left_at`.

## Backlog — I3

### GET /backlog

Tickets sin participación activa en ningún sprint y no desactivados.

Filtros: `origin` (`pendiente` para los que nunca estuvieron en un sprint, `devuelto` para los que volvieron), `priority`, `category`, `assignee_id`, `q`. Orden: `priority`, `-priority`, `created_at`, `-created_at`. Paginado.

Cada elemento incluye `returned_from_sprint` para que la UI explique el origen. La respuesta agrega:

    "meta": { "page": 1, "per_page": 20, "total": 23, "last_page": 2,
              "counts": { "pendiente": 15, "devuelto": 8 } }

## Sprints — I3

### GET /sprints

Filtros: `status`, `participant_id`, `q` (nombre y objetivo). Orden: `planned_start_date`, `-planned_start_date`, `created_at`, `-created_at`. Paginado.

### POST /sprints

Cuerpo: `name`, `goal`, `planned_start_date`, `planned_end_date`. El estado inicial es `creado` y lo fija el servidor.

- 201 con `Location`.
- 422 si `planned_end_date` es anterior a `planned_start_date`, o si el nombre ya existe entre sprints no finalizados.

Quien crea el sprint queda automáticamente como participante con su rol global.

### GET /sprints/:id

200 con el Sprint. 404 si no existe.

### PUT /sprints/:id

Cuerpo completo: `name`, `goal`, `planned_start_date`, `planned_end_date`. 200.

- 409 si el sprint está `finalizado`: un sprint cerrado no se edita.
- 422 si las fechas son incoherentes.
- `status`, `started_at` y `closed_at` no son editables aquí; enviarlos es 422.

### DELETE /sprints/:id

Borrado real, permitido sólo si `status = creado` y el sprint no tiene tickets ni participantes además de su creador. 204.

- 409 `CONFLICT` en cualquier otro caso, con mensaje que dice qué lo impide.

Un sprint que ya estuvo en proceso nunca se borra: es parte del historial.

### PUT /sprints/:id/status

Cuerpo `{ "status": "en_proceso" }` o `{ "status": "finalizado" }`.

Transiciones: `creado -> en_proceso -> finalizado`. Cualquier otra es 409 `INVALID_TRANSITION`. Reintentar `finalizado` sobre un sprint ya cerrado es 409 `ALREADY_CLOSED`, no un 200 silencioso.

Al pasar a `en_proceso` el servidor fija `started_at = now()` y envía `sprint.started` a los participantes.

Al pasar a `finalizado`, en **una sola transacción**:

1. Fija `closed_at = now()`.
2. Cierra las participaciones activas de los miembros con `left_at = closed_at` y `left_reason = sprint_closed`.
3. Para cada ticket con participación activa cuyo estado **no** sea `finalizado`: cierra su participación con `left_reason = sprint_closed` y lo devuelve al backlog. La fila de participación queda como historial; no se borra.
4. Los tickets `finalizado` conservan su participación cerrada y **no** vuelven al backlog.

Si cualquier paso falla, se revierte todo: el sprint sigue `en_proceso` y ningún ticket cambia. Los correos `sprint.closed` y `ticket.returned_to_backlog` se envían después del commit.

Respuesta 200:

    { "data": { "sprint": { ...Sprint },
                "returned_tickets": [ { "id": 41, "code": "UT-41", "status": "en_proceso" } ],
                "completed_tickets_count": 8 } }

### Participantes

`GET /sprints/:id/members` devuelve participantes activos; con `?include_past=true` incluye los que ya salieron, para auditoría.

`POST /sprints/:id/members` con `{ "user_id": 7, "sprint_role": "developer" }`. 201.

- 409 `DUPLICATE_MEMBER` si ya participa activamente.
- 422 si el usuario no existe, está desactivado o `sprint_role` no es válido.
- 409 si el sprint está `finalizado`.

Un usuario que salió y vuelve a agregarse genera una **nueva** fila de participación; no se reabre la anterior.

`PUT /sprints/:id/members/:userId` con `{ "sprint_role": "scrum_master" }`. 200. El rol dentro del sprint puede diferir del rol global; es el rol en el sprint el que manda para los permisos de ese sprint.

`DELETE /sprints/:id/members/:userId` cierra la participación con `left_reason = removed`. 204. 409 si el usuario tiene tickets asignados activos en ese sprint: primero se reasignan.

### Tickets del sprint

`GET /sprints/:id/tickets` con filtros `status`, `assignee_id`, `priority`, `q`. Paginado.

`POST /sprints/:id/tickets` con `{ "ticket_ids": [41, 42, 43] }`. Vincula varios tickets del backlog en una transacción. 201 con las participaciones creadas.

- 409 `TICKET_ALREADY_IN_SPRINT` si alguno ya tiene participación activa en otro sprint. La operación es todo o nada: no se vincula ninguno.
- 422 si algún id no existe o está desactivado.
- 409 si el sprint está `finalizado`.

**Unicidad activa**: un ticket tiene como máximo una participación con `left_at IS NULL`. Se garantiza en base de datos, no sólo en el servicio. Como MySQL no admite índices únicos parciales, se implementa con una columna generada `active_flag` que vale `1` cuando `left_at IS NULL` y `NULL` en caso contrario, más un índice único sobre `(ticket_id, active_flag)`. Coordinar con I2 en UT-02.

`DELETE /sprints/:id/tickets/:ticketId` devuelve el ticket al backlog: cierra la participación con `left_reason = removed`, deja `current_sprint` en `null` y `returned_from_sprint` apuntando a este sprint. 204. 409 si la participación ya está cerrada.

### GET /sprints/:id/board

Tablero del sprint agrupado por estado. Es una vista, no un recurso escribible: el tablero **no** cambia estados, para eso se usa `PUT /tickets/:id/status` de I2.

    {
      "data": {
        "sprint": { "id": 2, "name": "Sprint 2", "status": "en_proceso" },
        "columns": [
          { "status": "por_hacer", "total": 5, "tickets": [ { ...Ticket } ] },
          { "status": "en_proceso", "total": 3, "tickets": [] },
          { "status": "rechazado", "total": 1, "tickets": [] },
          { "status": "finalizado", "total": 3, "tickets": [] }
        ]
      }
    }

Las cuatro columnas se devuelven siempre, aunque estén vacías, para que la UI no invente el estado vacío. Cada columna admite `?per_column=50` con máximo 100.

### GET /sprints/:id/summary

Resumen para la pantalla de cierre: conteos por estado, participantes, y qué tickets volverían al backlog si se cerrara ahora. Es de sólo lectura y no cierra nada; la confirmación explícita de la UI llama después a `PUT /sprints/:id/status`.

    {
      "data": {
        "sprint": { ...Sprint },
        "by_status": { "por_hacer": 5, "en_proceso": 3, "rechazado": 1, "finalizado": 3 },
        "members": [ { "user": { "id": 7, "name": "Erik García" }, "sprint_role": "developer", "assigned_tickets": 4 } ],
        "would_return_to_backlog": 9
      }
    }

## Dashboard — I3

### GET /dashboard

Indicadores reales, sin cifras calculadas en el cliente. Acepta `?sprint_id=` para acotar; sin parámetro usa el sprint activo del usuario.

    {
      "data": {
        "active_sprint": { "id": 2, "name": "Sprint 2", "status": "en_proceso", "closed_at": null },
        "tickets_by_status": { "por_hacer": 5, "en_proceso": 3, "rechazado": 1, "finalizado": 3 },
        "tickets_by_priority": { "baja": 2, "media": 6, "alta": 4 },
        "backlog": { "pendiente": 15, "devuelto": 8 },
        "my_tickets": { "assigned": 4, "en_proceso": 2 },
        "sprints": { "creado": 1, "en_proceso": 1, "finalizado": 3 }
      }
    }

`active_sprint` es `null` si el usuario no participa en ninguno en proceso; la UI muestra estado vacío, no ceros. Todos los conteos respetan los permisos de quien consulta: nadie ve totales de sprints que no puede ver.
