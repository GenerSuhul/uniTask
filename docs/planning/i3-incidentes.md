# Incidentes de Integrante 3 — Erik (@EgarciaR04)

Extraído de [GenerSuhul/uniTask/issues](https://github.com/GenerSuhul/uniTask/issues) el 2026-09-04. Rama de trabajo: `r3`.
Fuente de verdad: los Issues de GitHub. Este archivo es copia de trabajo para planificar; si difiere, gana el Issue.

## Resumen

8 incidentes asignados a @EgarciaR04, todos en estado OPEN. Todos con etiqueta `integrante-3` y `pendiente-invitacion`.

| # | ID | Título | Prioridad | Hito | Depende de | Carpetas |
|---|---|---|---|---|---|---|
| [#3](https://github.com/GenerSuhul/uniTask/issues/3) | UT-03 | Definir contrato REST y matriz de permisos | P0 | Fundación | — | `docs/api` |
| [#18](https://github.com/GenerSuhul/uniTask/issues/18) | UT-18 | Implementar sprints, participantes y planificación | P0 | Módulos | #2, #3, #4, #5, #7 | `apps/backend`, `apps/frontend/src/app/features/sprints` |
| [#19](https://github.com/GenerSuhul/uniTask/issues/19) | UT-19 | Implementar backlog y relación ticket-sprint | P0 | Módulos | #11, #18 | `apps/backend`, `apps/frontend/src/app/features/backlog` |
| [#20](https://github.com/GenerSuhul/uniTask/issues/20) | UT-20 | Implementar ciclo de sprint y retorno al backlog | P0 | Módulos | #18, #19, #13 | `apps/backend`, `apps/frontend/src/app/features/sprints` |
| [#21](https://github.com/GenerSuhul/uniTask/issues/21) | UT-21 | Construir tablero de sprint y dashboard | P1 | Módulos | #19, #20, #13 | `apps/frontend/src/app/features/sprints`, `.../dashboard` |
| [#22](https://github.com/GenerSuhul/uniTask/issues/22) | UT-22 | Probar trazabilidad y retorno entre sprints | P0 | Integración | #20, #21, #16 | `docs/qa`, `apps/backend/tests` |
| [#23](https://github.com/GenerSuhul/uniTask/issues/23) | UT-23 | Preparar plan Azure y despliegue | P1 | Entrega | #1, #4, #3 | `infra/azure`, `docs/architecture` |
| [#24](https://github.com/GenerSuhul/uniTask/issues/24) | UT-24 | Desplegar y verificar demo en Azure | P1 | Entrega | #9, #17, #22, #23 | `infra/azure`, `docs/qa` |

## Estado de bloqueo (histórico, superado)

> Esta sección describe la situación de la primera sesión, cuando no existía código. **Ya no aplica**: `main` avanzó y las dependencias están resueltas. Se conserva como registro. Ver [avance en la rama r3](#avance-en-la-rama-r3).

`main`, `develop` y `r3` apuntaban al mismo commit (`19345b2`). El repositorio **no contiene código de aplicación**: no hay `package.json`, ni proyecto AdonisJS, ni proyecto Angular. `apps/backend` y `apps/frontend` son reservas con solo un README.

| Dependencia externa | Dueño | Estado | Bloquea |
|---|---|---|---|
| #1 UT-01 Base AdonisJS/Lucid/MySQL | @GenerSuhul | OPEN, sin código | 18, 19, 20, 22, 23, 24 |
| #4 UT-04 Base Angular/Tailwind/shell | @GenerSuhul | OPEN, sin código | 18, 19, 20, 21, 23, 24 |
| #5 UT-05 Login/sesión E2E | @GenerSuhul | OPEN | 18 |
| #7 UT-07 Usuarios y roles | @GenerSuhul | OPEN | 18 |
| #2 UT-02 Modelo de datos y migraciones | @EliezerG02 (I2) | OPEN | 18 |
| #11 UT-11 CRUD de tickets | @EliezerG02 (I2) | OPEN | 19 |
| #13 UT-13 Estados e historial | @EliezerG02 (I2) | OPEN | 20, 21 |
| #16 UT-16 Integración tickets/backlog | @EliezerG02 (I2) | OPEN | 22 |
| #9 UT-09 Validación de seguridad | @GenerSuhul | OPEN | 24 |
| #17 UT-17 Pruebas de tickets | @EliezerG02 (I2) | OPEN | 24 |
| [PR #25](https://github.com/GenerSuhul/uniTask/pull/25) guía UI UMG | @GenerSuhul | OPEN, sin integrar a develop | 18, 19, 20, 21, 22, 23, 24 |

Nota: las Issues de I2 aparecen asignadas a `@EliezerG02`, mientras el README y `tasks.json` nombran a `@GadielMilian02`. Confirmar con el equipo cuál es la cuenta correcta.

Consecuencia: solo **UT-03** no tiene dependencias y se puede cerrar de forma autónoma. **UT-23** es documental y se puede redactar al completo salvo las versiones exactas que fije UT-01/UT-04. El resto requiere que exista la aplicación.

## Avance en la rama r3

### Actualización 2026-09-04 (segunda sesión): main desbloqueó el trabajo

`main` avanzó 20 commits con la base real: AdonisJS + Lucid + MySQL, Angular + Tailwind, autenticación, usuarios, equipo Scrum, notificaciones y el módulo de tickets. Con eso quedaron satisfechas las dependencias UT-01, UT-02, UT-04, UT-05, UT-07, UT-11 y UT-13.

| # | ID | Estado | Entregable |
|---|---|---|---|
| #3 | UT-03 | **Completo** | `docs/api/` + [desviaciones](../api/deviations.md) frente al código real |
| #18 | UT-18 | **Completo** | Sprints, participantes con rol por sprint y planificación |
| #19 | UT-19 | **Completo** | Backlog con origen y vínculo ticket-sprint con unicidad activa |
| #20 | UT-20 | **Completo** | Ciclo del sprint y cierre transaccional con retorno al backlog |
| #21 | UT-21 | **Completo** | Tablero de sprint y resumen con datos reales |
| #22 | UT-22 | **Parcial** | E2E y colección Postman hechos; faltan capturas responsive |
| #23 | UT-23 | **Completo** salvo versiones | `infra/azure/` con plan, Pipelines, costos y operación |
| #24 | UT-24 | Bloqueado | Requiere aprobar costos y provisionar Azure |

Verificación: **34 pruebas automatizadas en verde** (13 nuevas de I3, 21 previas intactas) y **36 de 36 comprobaciones** del flujo completo contra la API real. Detalle en [verificación local I3](../qa/local-i3.md).

Lo entregado en código:

- Backend: 4 migraciones, 3 modelos, `SprintService`, 3 controladores y 20 rutas nuevas.
- Frontend: servicio de sprints, lista y detalle de sprint con tablero, backlog, resumen y el recorrido por sprints dentro del detalle del ticket.
- Pruebas: `apps/backend/tests/functional/sprints.spec.ts`.

### Decisión técnica que conviene revisar en equipo

La unicidad de participación activa de un ticket se garantiza **en la base de datos**, no solo en el servicio: MySQL no admite índices únicos parciales, así que se usa una columna generada `active_flag` que vale 1 mientras la participación está abierta y NULL cuando termina, más un índice único sobre `(ticket_id, active_flag)`. Así un ticket no puede quedar en dos sprints ni por una condición de carrera, y las participaciones cerradas siguen acumulándose como historial.

### Incidencia abierta, ajena a I3

`npm run db:up` invoca `docker compose` pero **el repositorio no contiene `docker-compose.yml`**, y `scripts/prepare-test-db.mjs` busca el contenedor `unitask-db-1` que ese archivo debería crear. Corresponde a UT-01 (@GenerSuhul). Reportado, no corregido, para no invadir su tarea.

### Estado anterior (primera sesión, antes de que main avanzara)


| # | ID | Estado del trabajo | Entregable |
|---|---|---|---|
| #3 | UT-03 | **Completo, listo para PR** | `docs/api/README.md`, `conventions.md`, `rest-contract.md`, `permissions-matrix.md` |
| #23 | UT-23 | **Completo salvo versiones de UT-01/UT-04** | `infra/azure/README.md`, `deployment-plan.md`, `pipelines.md`, `costs.md`, `operations.md` |
| #24 | UT-24 | Preparado, no ejecutable | `docs/qa/azure-verification.md` con la lista de comprobación |
| #18 | UT-18 | Bloqueado | Requiere base AdonisJS (UT-01) y Angular (UT-04) |
| #19 | UT-19 | Bloqueado | Requiere UT-18 y el CRUD de tickets de UT-11 |
| #20 | UT-20 | Bloqueado | Requiere UT-18, UT-19 y los estados de UT-13 |
| #21 | UT-21 | Bloqueado | Requiere UT-19, UT-20 y la shell de UT-04 |
| #22 | UT-22 | Bloqueado | Requiere que exista la aplicación para probarla |

La guía UI del [PR #25](https://github.com/GenerSuhul/uniTask/pull/25) se integró en `r3` para poder aplicar los criterios que la referencian. No se tocó `develop` ni el PR de Gener.

### Qué desbloquea qué

El camino crítico de I3 pasa entero por I1: sin UT-01 y UT-04 no hay dónde escribir código de sprints. En cuanto existan:

1. UT-18 sprints y participantes — es la base de todo lo demás de I3.
2. UT-19 backlog, en cuanto UT-11 dé el modelo de ticket.
3. UT-20 ciclo y retorno, que es la pieza que demuestra la trazabilidad del proyecto.
4. UT-21 tablero y dashboard, ya con datos reales.
5. UT-22 pruebas E2E y colección Postman.
6. UT-24 despliegue, sólo tras aprobar costos.

### Decisiones que I3 dejó propuestas y esperan al equipo

Están en [la matriz de permisos](../api/permissions-matrix.md#7-decisiones-abiertas): reapertura de tickets finalizados, sesión por token frente a cookie, restricción del último Product Owner activo, orden manual del backlog y uso de `If-Unmodified-Since`. Ninguna se da por tomada.

Además, en Azure: [la lista de aprobación de costos](../../infra/azure/costs.md#6-qué-se-aprueba) necesita respuesta del equipo antes de crear cualquier recurso.

## Detalle por incidente

### #3 — UT-03 Definir contrato REST y matriz de permisos (P0, Fundación)

Criterios de aceptación:

- [ ] Acordar endpoints, verbos, JSON, errores, filtros y paginación con I1/I2.
- [ ] Definir permisos por rol/recurso, sesión, eventos de correo y transiciones permitidas.
- [ ] El contrato debe incluir explícitamente GET, POST, PUT y DELETE y política segura de borrado; PATCH no sustituye los verbos pedidos.

Sin dependencias. Entrega: PR hacia `develop` con evidencia sanitizada y revisión de un compañero.

### #18 — UT-18 Implementar sprints, participantes y planificación (P0, Módulos)

Criterios de aceptación:

- [ ] Migraciones/modelos y asignación PO/SM/desarrolladores.
- [ ] CRUD/planificación Angular con API real.
- [ ] Probar miembros duplicados, roles inválidos y permisos.
- [ ] Aplicar `docs/ui/README.md` y `docs/ui/screens.md`, reutilizar core/shared y adjuntar checklist UI con estados y evidencia de API real.

### #19 — UT-19 Implementar backlog y relación ticket-sprint (P0, Módulos)

Criterios de aceptación:

- [ ] Backlog de pendientes/devueltos con filtros.
- [ ] Vincular tickets preservando participaciones históricas; acordar unicidad activa.
- [ ] Probar duplicados, tickets inválidos y autorización.
- [ ] Aplicar guía UI, reutilizar core/shared y adjuntar checklist UI con evidencia de API real.

### #20 — UT-20 Implementar ciclo de sprint y retorno al backlog (P0, Módulos)

Criterios de aceptación:

- [ ] Creado/en proceso/finalizado con fechas automáticas del servidor.
- [ ] Cerrar en transacción: devolver no finalizados conservando participaciones previas.
- [ ] Probar doble cierre, rollback y conservación de finalizados.
- [ ] Aplicar guía UI, reutilizar core/shared y adjuntar checklist UI con evidencia de API real.

### #21 — UT-21 Construir tablero de sprint y dashboard (P1, Módulos)

Criterios de aceptación:

- [ ] Tablero/resumen con datos reales.
- [ ] Cambios de estado usan API de I2 y respetan permisos.
- [ ] Probar vacíos/carga/errores y actualización tras cierre; drag-and-drop opcional.
- [ ] Aplicar guía UI, reutilizar core/shared y adjuntar checklist UI con evidencia de API real.

### #22 — UT-22 Probar trazabilidad y retorno entre sprints (P0, Integración)

Criterios de aceptación:

- [ ] E2E ticket en sprint A -> retorno -> sprint B conservando historial A.
- [ ] Verificar estados/fechas/participantes y rollback.
- [ ] Evidencias y notas REST/Azure; no DOCX.
- [ ] Demostrar GET/POST/PUT/DELETE, HTTP/JSON, validación y consumo Angular con colección Postman/Insomnia sanitizada.
- [ ] Validar coherencia visual de backlog/sprints/tablero/dashboard con guía UI y estados responsive.

### #23 — UT-23 Preparar plan Azure y despliegue (P1, Entrega)

Criterios de aceptación:

- [ ] Definir Static Web Apps, App Service, MySQL, versiones y configuración.
- [ ] Estimar costos y obtener aprobación antes de provisionar recursos pagos.
- [ ] Plan de secretos, HTTPS/CORS, migraciones, backups y rollback.
- [ ] Incluir Azure Pipelines explícitamente: conceptos, etapas fuente/validación/build/despliegue, secretos y aprobaciones; no sustituir la investigación por GitHub Actions.

### #24 — UT-24 Desplegar y verificar demo en Azure (P1, Entrega)

Criterios de aceptación:

- [ ] Solo después de aprobar recursos: desplegar frontend/backend/MySQL y migraciones.
- [ ] Probar auth, correo, tickets y cierre/retorno en URL real con equipo.
- [ ] Registrar evidencias; no marcar terminado si solo funciona local.
- [ ] Recorrer los servicios Azure requeridos y explicar configuración, seguridad y conexión MySQL con pruebas desde Angular.

## Reglas de entrega que aplican a los 8

- PR hacia `develop`, nunca a `main`. Revisión cruzada: I3 revisa I1, I1 revisa I2, I2 revisa I3. No autoaprobar.
- Rama corta desde `develop` por tarea: `codex/ut-XX-descripcion`. Usar `Refs #N` y cerrar la Issue tras aceptar la entrega.
- Terminado técnico: criterios demostrados, Angular consumiendo backend real (no solo mocks), permisos positivos y negativos, migraciones/seeders reproducibles, evidencia sanitizada y nota técnica.
- No subir `.env`, tokens, contraseñas, dumps ni datos personales.
- No generar DOCX/PDF/presentación todavía; están diferidos.
