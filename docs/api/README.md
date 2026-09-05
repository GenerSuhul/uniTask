# Contrato REST de uniTask — UT-03

Responsable: I3, Erik (@EgarciaR04). Issue [#3](https://github.com/GenerSuhul/uniTask/issues/3).

Estado: auth, perfil, usuarios, equipo Scrum, notificaciones y tickets **ya están implementados** por I1 e I2; su comportamiento real se documenta en [verificación local I1](../qa/local-i1.md) e [I2](../qa/local-i2.md). Las rutas de sprints, backlog y dashboard las implementa I3.

Donde este contrato y el código difieran, **manda el código ya integrado en `main`**: las diferencias detectadas están registradas en [desviaciones](deviations.md).

## Documentos

| Documento | Contenido |
|---|---|
| [Convenciones](conventions.md) | Versionado, formato JSON, envoltura, verbos, códigos HTTP, catálogo de errores, paginación, sesión, CORS, concurrencia, política de borrado |
| [Contrato de endpoints](rest-contract.md) | Ruta por ruta con cuerpo, respuestas, códigos y reglas de negocio |
| [Matriz de permisos](permissions-matrix.md) | Permisos por rol y recurso, transiciones de estado, eventos de correo, casos negativos obligatorios y decisiones abiertas |
| [Desviaciones](deviations.md) | Dónde el código integrado difiere de este contrato y por qué manda el código |

## Reparto por módulo

| Módulo | Rutas | Dueño | Estado |
|---|---|---|---|
| Auth | `/auth/login`, `/auth/logout`, `/auth/me`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/change-password` | I1 | Implementado |
| Usuarios | `/users`, `/users/:id`, `/roles` | I1 | Implementado |
| Equipo Scrum | `/teams`, `/teams/:id`, `/teams/:id/members`, `/teams/:id/available-users` | I1 | Implementado |
| Notificaciones | `/notifications`, `/notifications/:id/read`, `/notifications/read-all` | I1 | Implementado |
| Tickets | `/tickets`, `/tickets/:id`, `/tickets/:id/assignee`, `/tickets/:id/status` | I2 | Implementado |
| Comentarios e historial | `/tickets/:id/comments`, `/tickets/:id/history` | I2 | Implementado |
| Backlog | `/backlog` | I3 | Implementado en UT-19 |
| Sprints | `/sprints`, `/sprints/:id`, `/sprints/:id/members`, `/sprints/:id/tickets`, `/sprints/:id/status`, `/sprints/:id/board`, `/sprints/:id/summary` | I3 | Implementado en UT-18 y UT-20 |
| Trazabilidad | `/tickets/:id/sprints` | I3 | Implementado en UT-19 |
| Resumen | `/dashboard` | I3 | Implementado en UT-21 |

## Decisiones tomadas en UT-03

1. **Los cuatro verbos son explícitos.** GET, POST, PUT y DELETE aparecen sobre recursos reales. `PATCH` no se usa en la v1: no sustituye a los verbos pedidos y las actualizaciones parciales de dominio se modelan como subrecursos con `PUT`, lo que además permite validar transiciones y registrar historial.
2. **El borrado nunca destruye trazabilidad.** Usuarios, tickets y comentarios se desactivan lógicamente; el historial de estados no expone `PUT` ni `DELETE`; un sprint sólo se borra de verdad si nunca llegó a iniciarse. Detalle en [convenciones](conventions.md#11-política-de-borrado).
3. **Un ticket tiene como máximo una participación de sprint activa**, garantizado por índice único en base de datos y no sólo por código. Las participaciones cerradas se conservan: son la evidencia del retorno al backlog que pide UT-22.
4. **El servidor fija las fechas de negocio.** `started_at` y `closed_at` de sprint no son editables por ningún endpoint; no se puede simular un cierre editando fechas.
5. **La autorización es del servidor.** Angular oculta controles por comodidad; cada endpoint revalida rol y pertenencia. Un recurso que el solicitante no debe conocer responde 404, no 403.
6. **El correo se envía después del commit**, con reintentos y clave de idempotencia. Una transacción revertida no genera correo.

## Decisiones que faltan acordar

Están listadas en la [matriz de permisos](permissions-matrix.md#7-decisiones-abiertas): reapertura de tickets finalizados, sesión por token frente a cookie, restricción del último Product Owner activo, orden manual del backlog y uso de `If-Unmodified-Since`. Ninguna se da por tomada por estar escrita.

## Qué debe entregar cada módulo

- Colección Postman o Insomnia exportada y **sanitizada**, con la petición de autenticación y los casos negativos de su recurso.
- Pruebas positivas y negativas: al menos los casos de la [tabla de comprobaciones obligatorias](permissions-matrix.md#6-comprobaciones-negativas-obligatorias) que apliquen.
- Evidencia de consumo desde Angular. Una pantalla con datos simulados no cuenta como entregada.
