# Módulo de tickets de I2 — nota técnica y verificación

Fecha de auditoría: 2026-09-04. Fuente: `codex/i2-tickets`, integrada y corregida en `codex/i1-fundacion-auth`. Alcance Integrante 2: tickets, asignación, comentarios, historial y correo de notificación. No incluye sprints/backlog (I3) ni representa el documento académico.

## Base sobre la que se construyó

Se integró la base de I1 (`codex/i1-fundacion-auth`) que aporta AdonisJS 7 + Lucid + MySQL, sesión/CSRF, roles (PO/SM/Developer) y el shell Angular. Este módulo de tickets se apoya en esa identidad y permisos; no modifica sprints.

## Modelo de datos (migraciones Lucid)

Orden tras las migraciones de identidad:

| Tabla | Columnas clave | Relaciones |
|---|---|---|
| `tickets` | título, descripción, categoría (tarea/mejora/error), prioridad (baja/media/alta), estado (por_hacer/en_proceso/rechazado/finalizado), creator, assignee, `sprint_id` (índice, sin FK aún), `archived_at` | creator→users, assignee→users (nullable), comentarios e historial |
| `ticket_comments` | ticket, autor, contenido | ticket→tickets (CASCADE), autor→users (RESTRICT) |
| `ticket_histories` | ticket, autor, campo, valor_anterior, valor_nuevo, comentario | ticket→tickets (CASCADE), autor→users (RESTRICT) |

- `sprint_id` queda como columna con índice para que I3 la convierta en FK real al crear su tabla. No se creó la tabla `sprints` (fuera de alcance I2).
- Los timestamps son UTC (`created_at`/`updated_at`).
- El historial es **inmutable**: cada creación, edición, asignación, estado, comentario y archivo inserta su evento en la misma transacción que el cambio principal.

## Transiciones de estado acordadas (predeterminado del equipo)

```
por_hacer → en_proceso, rechazado
en_proceso → finalizado, rechazado, por_hacer
rechazado → por_hacer, en_proceso
finalizado → por_hacer   (reapertura correctiva)
```

Transición inválida devuelve 422 `INVALID_STATE_TRANSITION`. Pendientes de confirmación con I3 para el ciclo de sprints (UT-13/UT-16).

## Contrato REST implementado (prefijo `/api/v1`)

| Método | Ruta | Acceso |
|---|---|---|
| GET | /tickets | Autenticado (filtros y paginación) |
| POST | /tickets | Autenticado (asignar solo PO/SM) |
| GET | /tickets/assignable-users | PO/SM (selector de responsables) |
| GET | /tickets/:id | Autenticado |
| PUT | /tickets/:id | PO/SM o developer creador/responsable |
| GET | /tickets/:id/comments | Autenticado |
| POST | /tickets/:id/comments | PO/SM o developer creador/responsable |
| GET | /tickets/:id/history | Autenticado |
| POST | /tickets/:id/status | PO/SM o developer creador/responsable (transición validada) |
| PUT | /tickets/:id/assignee | PO/SM |
| DELETE | /tickets/:id | PO/SM, con política de trazabilidad |

Formato de error coherente con I1: `{ error: { code?, message, fields? } }`. Respuestas de lista con `{ data, meta }` de Lucid.

## Correo de notificación (best-effort)

Reutiliza el transporte nodemailer/SMTP de I1 (Mailpit en local). Se envía **después del commit** de la transacción, no dentro, para no romper el flujo si falla el SMTP:
- Asignación → al nuevo responsable.
- Cambio de estado → al responsable actual.
- Actualización de campos → al responsable actual.

## Política de archivo compatible con trazabilidad

`DELETE` realiza una baja lógica mediante `archived_at`, registra el evento y oculta el ticket de consultas activas. No destruye comentarios ni historial. Solo PO/SM puede archivar.

## Pruebas

- `tests/unit/ticket_validation.spec.ts`: validación de categoría/prioridad, título corto, estados conocidos y comentario no vacío.
- `tests/functional/tickets.spec.ts`: PO crea/asigna/cambia estado/comenta; transición inválida → 422; developer no puede reasignar ni modificar/comentar un ticket ajeno → 403; archivo preserva historial y oculta el ticket.
- `npm run test:prepare` recrea, migra y siembra exclusivamente `unitask_test`; luego `npm --prefix apps/backend test`. Auditoría aprobada: 17/17 pruebas totales.
- Flujo Angular comprobado en navegador: crear, cambiar estado, comentar, actualizar historial y diseño adaptable 1440/768/375.

## Pendiente / no marcar terminado

- Confirmar con I3 el ciclo sprint y la relación `sprint_id` real (UT-16).
- La reapertura desde `finalizado` es una decisión del equipo, no una regla cerrada.
- Reintentos, deduplicación y cola de correo robusta siguen pendientes; el envío actual es best-effort después del commit.
- No se modificó `infra/azure` ni módulos de I1 (auth/usuarios) ni I3 (sprints/backlog).
