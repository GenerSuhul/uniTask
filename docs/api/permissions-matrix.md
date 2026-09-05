# Matriz de permisos, transiciones y eventos — UT-03

Propuesta de I3 (@EgarciaR04) para acordar con I1 y I2. Estado: **propuesta, no implementada**. Acompaña a [convenciones](conventions.md) y [contrato de endpoints](rest-contract.md).

## 1. Principios

1. **La autorización vive en el servidor.** El guard de Angular y los botones ocultos son comodidad de la interfaz, no seguridad. Cada endpoint revalida rol y pertenencia aunque el cliente ya lo haya comprobado.
2. **El rol se deriva del token**, nunca del cuerpo, la query ni una cabecera. Un cliente que envíe `role` recibe 422.
3. **Rol global y rol en el sprint son cosas distintas.** El rol global (`users.role`) decide qué puede hacer alguien en usuarios y tickets. El rol dentro del sprint (`sprint_members.sprint_role`) decide qué puede hacer en *ese* sprint. Para operaciones de sprint manda el rol del sprint; si la persona no participa, se evalúa sólo su rol global.
4. **Pertenencia antes que rol.** Ser `scrum_master` global no da poder sobre un sprint ajeno. La única excepción es `product_owner`, que tiene lectura sobre todos los sprints por necesidad de supervisión.
5. **Nadie se eleva a sí mismo.** Un usuario no puede cambiar su propio rol ni desactivarse, aunque el rol le permita hacerlo con terceros.
6. **Ocultar no es denegar.** Si un recurso no debe ser conocido por el solicitante, la respuesta es 404, no 403. La columna "No visible" de las tablas indica dónde aplica.

## 2. Roles

| Rol | Código | Alcance previsto |
|---|---|---|
| Product Owner | `product_owner` | Define prioridades y objetivos; supervisa todos los sprints; administra usuarios |
| Scrum Master | `scrum_master` | Conduce los sprints en los que participa: planifica, inicia, cierra y gestiona participantes |
| Desarrollador | `developer` | Trabaja tickets: los crea, comenta y mueve entre estados dentro de su sprint |

Son los tres roles que pide el requisito del curso. No se añaden roles adicionales ni un superadministrador implícito.

## 3. Matriz por recurso

Leyenda: **Sí** permitido · **No** denegado (403) · **404** denegado ocultando la existencia · **Propio** sólo sobre el registro propio · **Miembro** sólo si participa activamente en el sprint afectado.

### Autenticación

| Operación | PO | SM | Dev | Anónimo |
|---|---|---|---|---|
| `POST /auth/login` | Sí | Sí | Sí | Sí |
| `POST /auth/logout` | Sí | Sí | Sí | 401 |
| `GET /auth/me` | Sí | Sí | Sí | 401 |
| `POST /auth/forgot-password` | Sí | Sí | Sí | Sí |
| `POST /auth/reset-password` | Sí | Sí | Sí | Sí |
| `PUT /auth/password` | Propio | Propio | Propio | 401 |

### Usuarios

| Operación | PO | SM | Dev |
|---|---|---|---|
| `GET /users` | Sí | Sí | Sí (nombre, correo, rol; sin datos de administración) |
| `GET /users/:id` | Sí | Sí | Sí |
| `POST /users` | Sí | No | No |
| `PUT /users/:id` | Sí, salvo su propio rol | Propio (nombre y correo) | Propio (nombre y correo) |
| `DELETE /users/:id` | Sí, salvo a sí mismo | No | No |
| `GET /roles` | Sí | Sí | Sí |

La lista de usuarios es visible para los tres roles porque asignar tickets y participantes lo exige. Lo que se restringe es crear, cambiar rol y desactivar.

### Tickets

| Operación | PO | SM | Dev |
|---|---|---|---|
| `GET /tickets`, `GET /tickets/:id` | Sí | Sí | Sí |
| `POST /tickets` | Sí | Sí | Sí |
| `PUT /tickets/:id` | Sí | Miembro del sprint del ticket, o cualquiera si está en backlog | Autor o responsable |
| `DELETE /tickets/:id` | Sí | Miembro | No |
| `PUT /tickets/:id/assignee` | Sí | Miembro | Sólo puede autoasignarse un ticket sin responsable |
| `PUT /tickets/:id/status` | Sí | Miembro | Responsable del ticket |
| `GET /tickets/:id/comments` | Sí | Sí | Sí |
| `POST /tickets/:id/comments` | Sí | Sí | Sí |
| `PUT /tickets/:id/comments/:commentId` | Propio | Propio | Propio |
| `DELETE /tickets/:id/comments/:commentId` | Sí | Propio | Propio |
| `GET /tickets/:id/history` | Sí | Sí | Sí |

Los tickets son visibles para todo el equipo: es un tablero Scrum, no un sistema compartimentado. La restricción real está en quién los modifica.

### Sprints

| Operación | PO | SM | Dev |
|---|---|---|---|
| `GET /sprints` | Todos | Los suyos y los `creado` sin miembros | Los suyos |
| `GET /sprints/:id` | Sí | Miembro, si no 404 | Miembro, si no 404 |
| `POST /sprints` | Sí | Sí | No |
| `PUT /sprints/:id` | Sí | Miembro con `sprint_role = scrum_master` | No |
| `DELETE /sprints/:id` | Sí | Creador del sprint | No |
| `PUT /sprints/:id/status` | Sí | Miembro con `sprint_role = scrum_master` | No |
| `GET /sprints/:id/members` | Sí | Miembro | Miembro |
| `POST /sprints/:id/members` | Sí | Miembro SM | No |
| `PUT /sprints/:id/members/:userId` | Sí | Miembro SM | No |
| `DELETE /sprints/:id/members/:userId` | Sí | Miembro SM | No |
| `GET /sprints/:id/tickets` | Sí | Miembro | Miembro |
| `POST /sprints/:id/tickets` | Sí | Miembro SM | No |
| `DELETE /sprints/:id/tickets/:ticketId` | Sí | Miembro SM | No |
| `GET /sprints/:id/board` | Sí | Miembro | Miembro |
| `GET /sprints/:id/summary` | Sí | Miembro | Miembro |
| `GET /tickets/:id/sprints` | Sí | Sí | Sí |

Un sprint que el solicitante no puede ver responde **404**, no 403: saber que existe el "Sprint de rediseño" ya es información.

`GET /tickets/:id/sprints` es visible para todos aunque los sprints en sí no lo sean, porque la trazabilidad del ticket es el requisito central del proyecto. Devuelve nombre y estado del sprint, no su contenido.

### Backlog y dashboard

| Operación | PO | SM | Dev |
|---|---|---|---|
| `GET /backlog` | Sí | Sí | Sí |
| `GET /dashboard` | Sí | Sí | Sí, acotado a sus sprints |

`GET /dashboard` nunca filtra por rol el hecho de responder, pero sí los números: los conteos se calculan sobre los sprints que el solicitante puede ver.

## 4. Transiciones de estado

### Ticket

| Desde | `por_hacer` | `en_proceso` | `rechazado` | `finalizado` |
|---|---|---|---|---|
| `por_hacer` | — | Permitida | Permitida | **No** |
| `en_proceso` | Permitida | — | Permitida | Permitida |
| `rechazado` | Permitida | **No** | — | **No** |
| `finalizado` | **No** | **No** | **No** | — |

Reglas:

- Toda transición exige comentario. Sin comentario es 422; no se registra historial mudo.
- Un ticket no salta de `por_hacer` a `finalizado`: pasa por `en_proceso`. Evita cerrar trabajo que nunca se hizo.
- `rechazado` sólo vuelve a `por_hacer`. Retomar trabajo rechazado es una decisión explícita, no un atajo a "en proceso".
- Quién puede ejecutarla: PO siempre; SM sobre tickets del sprint que conduce; Desarrollador sólo sobre tickets donde es responsable.
- Un ticket en un sprint `finalizado` no admite cambios de estado: 409.

### Sprint

| Desde | `creado` | `en_proceso` | `finalizado` |
|---|---|---|---|
| `creado` | — | Permitida | **No** |
| `en_proceso` | **No** | — | Permitida |
| `finalizado` | **No** | **No** | — |

Reglas:

- Lineal y sin retorno. Un sprint cerrado no se reabre: se crea uno nuevo y se le vinculan los tickets devueltos.
- `creado -> en_proceso` exige al menos un participante y un ticket vinculado; si no, 409.
- `en_proceso -> finalizado` ejecuta el retorno al backlog descrito en el [contrato](rest-contract.md#put-sprintsidstatus), en transacción.
- Reintentar el cierre devuelve 409 `ALREADY_CLOSED`. El doble cierre no es idempotente por diseño: hay que notarlo, no absorberlo.
- Las fechas `started_at` y `closed_at` las pone el servidor. No hay endpoint que las escriba.

## 5. Eventos de correo

Contrato de eventos. La implementación del envío es de I1 (infraestructura de correo, UT-06) y I2 (eventos de ticket, UT-15); I3 dispara los de sprint en UT-20.

| Evento | Se dispara en | Destinatarios | Contenido mínimo |
|---|---|---|---|
| `auth.password_reset_requested` | `POST /auth/forgot-password` | Titular de la cuenta, si existe | Enlace con token de un uso y su vencimiento |
| `auth.password_changed` | `PUT /auth/password`, `POST /auth/reset-password` | Titular | Aviso del cambio y cómo reportarlo si no fue él |
| `ticket.assigned` | `PUT /tickets/:id/assignee` | Nuevo responsable; el anterior si lo había | Código, título, sprint actual, quién asignó |
| `ticket.status_changed` | `PUT /tickets/:id/status` | Responsable y autor del ticket, menos quien hizo el cambio | Estado anterior y nuevo, comentario, autor |
| `ticket.commented` | `POST /tickets/:id/comments` | Responsable y autor, menos el comentarista | Código, título, extracto del comentario |
| `ticket.returned_to_backlog` | Cierre de sprint y `DELETE /sprints/:id/tickets/:ticketId` | Responsable del ticket | Código, sprint del que vuelve, motivo |
| `sprint.started` | `PUT /sprints/:id/status` a `en_proceso` | Participantes activos | Nombre, objetivo, fechas planificadas |
| `sprint.closed` | `PUT /sprints/:id/status` a `finalizado` | Participantes activos y PO | Conteo de finalizados y de devueltos al backlog |

Reglas transversales:

- **Se envía siempre después del commit.** Una transacción revertida no genera correo. Nunca se envía dentro de la transacción.
- Un fallo de correo no revierte la operación de negocio ni devuelve error 500 al usuario: se registra y se reintenta.
- Reintentos: hasta 3, con espera creciente. Cada evento lleva una clave de idempotencia (`evento + recurso + timestamp del cambio`) para no duplicar en un reintento.
- Quien ejecuta la acción no se notifica a sí mismo.
- En desarrollo y pruebas se usa un buzón de sandbox. Nunca se envía a direcciones reales de terceros en la demo.
- El correo no transporta datos sensibles: sin contraseñas, sin tokens de sesión, sin volcados.

## 6. Comprobaciones negativas obligatorias

Cada módulo demuestra al menos estos casos en su PR. Son la evidencia de que la autorización está en el servidor.

| Caso | Petición | Esperado |
|---|---|---|
| Sin sesión | `GET /sprints` sin cabecera | 401 `UNAUTHENTICATED` |
| Token vencido | `GET /auth/me` con token expirado | 401 `SESSION_EXPIRED` |
| Rol insuficiente | Dev hace `POST /sprints` | 403 `FORBIDDEN` |
| No participante | Dev hace `GET /sprints/:id` de un sprint ajeno | 404 `NOT_FOUND` |
| Recurso ajeno | Dev hace `PUT /tickets/:id/status` de un ticket que no le asignaron | 403 `FORBIDDEN` |
| Elevación propia | PO hace `PUT /users/:suPropioId` cambiándose el rol | 403 `FORBIDDEN` |
| Transición inválida | `PUT /tickets/:id/status` de `finalizado` a `en_proceso` | 409 `INVALID_TRANSITION` |
| Doble cierre | `PUT /sprints/:id/status` a `finalizado` dos veces | 409 `ALREADY_CLOSED` |
| Miembro duplicado | `POST /sprints/:id/members` con un usuario ya activo | 409 `DUPLICATE_MEMBER` |
| Ticket en dos sprints | `POST /sprints/:id/tickets` con un ticket ya vinculado | 409 `TICKET_ALREADY_IN_SPRINT` |
| Validación | `POST /tickets` con `title` vacío | 422 `VALIDATION_FAILED` con `details` |
| Rol inyectado | `POST /users` con `role` inválido | 422 `VALIDATION_FAILED` |
| Estado inyectado | `POST /tickets` enviando `status` | 422 `VALIDATION_FAILED` |

## 7. Decisiones abiertas

Requieren acuerdo del equipo antes de que empiece la implementación. I3 propone; deciden los tres.

1. **Reapertura de tickets finalizados.** Propuesta: permitir `finalizado -> por_hacer` sólo a PO y SM, con comentario obligatorio y entrada de historial. Hasta acordarlo, `finalizado` es terminal (409). Afecta a UT-13 (I2) y UT-20 (I3).
2. **Sesión por token frente a cookie.** Propuesta razonada en las [convenciones](conventions.md#8-sesión). Decide I1 en UT-05; si cambia, se actualiza este documento antes de programar.
3. **Un solo `product_owner` activo.** Propuesta: no se restringe la cantidad, pero `DELETE /users/:id` impide desactivar al último PO activo. Afecta a UT-07 (I1).
4. **Ordenar el backlog manualmente.** No está en la v1. Si el equipo lo quiere, se modela como `PUT /backlog/order` con la lista completa de ids, no como un campo `position` editable ticket a ticket.
5. **Concurrencia con `If-Unmodified-Since`.** El campo `updated_at` es obligatorio desde ya; aplicar la cabecera es opcional en v1. Decidir si se exige en `PUT /tickets/:id/status`, que es donde más probable es el choque.

Registrado por I3 el 2026-09-04. Ninguna de estas decisiones se da por tomada por el hecho de estar escrita aquí.
