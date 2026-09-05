# Verificación local — I3: backlog, sprints, tablero y resumen

Responsable: Erik (@EgarciaR04). Issues [#18](https://github.com/GenerSuhul/uniTask/issues/18), [#19](https://github.com/GenerSuhul/uniTask/issues/19), [#20](https://github.com/GenerSuhul/uniTask/issues/20), [#21](https://github.com/GenerSuhul/uniTask/issues/21), [#22](https://github.com/GenerSuhul/uniTask/issues/22).

Fecha de ejecución: 2026-09-04. Entorno: local, MySQL 8.0 en contenedor, Node 25, Angular y AdonisJS del repositorio.

**Ejecutado en local. No hay despliegue en Azure**, así que UT-24 sigue abierta; ver [verificación en Azure](azure-verification.md).

## Cómo reproducir

    npm run setup            # genera .env locales y credenciales de demostración
    npm run db:up            # levanta MySQL (ver nota al final)
    npm --prefix apps/backend run dev
    npm --prefix apps/frontend start

Las credenciales de demostración quedan en `.local/ACCESO-LOCAL.txt`, que está fuera del control de versiones.

Pruebas automatizadas:

    node scripts/prepare-test-db.mjs
    npm --prefix apps/backend test

## Resultado de las pruebas automatizadas

    Tests  34 passed (34)
    Time   2s

De esas, **13 son nuevas de I3** en `apps/backend/tests/functional/sprints.spec.ts`. Las 21 de I1 e I2 siguen pasando sin cambios.

| Prueba | Comprueba |
|---|---|
| El sprint nace en estado creado | Estado inicial y que el servidor no fija fechas reales al crear |
| Participante duplicado | 409 `DUPLICATE_MEMBER` |
| Ticket en dos sprints | 409 `TICKET_ALREADY_IN_SPRINT` y que la operación es todo o nada |
| Cierre del sprint | Lo no finalizado vuelve al backlog, lo finalizado se queda, las participaciones quedan cerradas con motivo |
| Doble cierre | 409 `ALREADY_CLOSED` en lugar de repetir el efecto |
| Retorno entre sprints | Un ticket devuelto conserva las dos participaciones con sus fechas |
| Devolver al backlog | Registra de qué sprint vino y aparece con origen `devuelto` |
| Permisos de desarrollador | 403 al conducir sprints; 404 al consultar un sprint ajeno |
| Sin sesión | 401 |
| Tablero | Las cuatro columnas se devuelven siempre, incluso vacías |
| Sprint con tickets | 409 `SPRINT_HAS_TICKETS` al intentar borrarlo |
| Sprint sin tickets | 409 `SPRINT_EMPTY_BACKLOG` al intentar iniciarlo |
| Dashboard | Devuelve los conteos calculados en el servidor |

## Flujo completo verificado contra la API real

Ejecutado con la API levantada y sesión real, sobre MySQL con datos sembrados. 36 de 36 comprobaciones correctas.

El recorrido reproduce el flujo que pide el plan: **crear sprint A → participantes → planificar desde el backlog → iniciar → finalizar un ticket y dejar otro pendiente → cerrar el sprint → el pendiente vuelve al backlog → replanificarlo en el sprint B → comprobar que conserva el historial del sprint A**.

Verificado en ese recorrido:

- El sprint se crea en `creado` y sin `startedAt`.
- Fin anterior a inicio devuelve 422.
- Participante duplicado devuelve 409; rol de sprint inválido devuelve 422.
- El backlog informa cuántos tickets nunca se planificaron y cuántos volvieron.
- Vincular tickets los saca del backlog; vincular uno ya vinculado devuelve 409 y no mueve ninguno.
- Iniciar dos veces devuelve 409 `INVALID_TRANSITION`.
- El resumen previo al cierre anticipa correctamente cuántos volverán al backlog.
- Al cerrar: el ticket finalizado se queda en el sprint, el pendiente vuelve, `closedAt` lo pone el servidor.
- Cerrar de nuevo devuelve 409 `ALREADY_CLOSED`; editar un sprint cerrado devuelve 409.
- El ticket devuelto aparece en el backlog con origen `devuelto` y conserva de qué sprint volvió.
- Tras replanificarlo en el sprint B, `GET /tickets/:id/sprints` devuelve **dos** participaciones: la del sprint A cerrada con motivo `sprint_closed` y su estado de salida, y la del sprint B activa.
- El historial del ticket registra los tres movimientos de sprint: entrada a A, retorno al backlog y entrada a B.
- Permisos: un desarrollador recibe 403 al crear un sprint o cambiar su estado, y **404** al consultar un sprint en el que no participa. Sin sesión, 401.

## Cobertura de los criterios

| Criterio | Estado |
|---|---|
| UT-18 migraciones, modelos y asignación PO/SM/desarrolladores | Cumplido |
| UT-18 CRUD y planificación en Angular con API real | Cumplido |
| UT-18 miembros duplicados, roles inválidos y permisos | Cumplido |
| UT-19 backlog de pendientes y devueltos con filtros | Cumplido |
| UT-19 vincular preservando participaciones históricas | Cumplido |
| UT-19 unicidad activa acordada | Cumplido, garantizada en base de datos |
| UT-20 creado/en proceso/finalizado con fechas del servidor | Cumplido |
| UT-20 cierre en transacción devolviendo lo no finalizado | Cumplido |
| UT-20 doble cierre, rollback y conservación de finalizados | Cumplido |
| UT-21 tablero y resumen con datos reales | Cumplido |
| UT-21 cambios de estado por la API de I2 respetando permisos | Cumplido: el tablero es de solo lectura y enlaza al detalle del ticket |
| UT-21 vacíos, carga y errores | Cumplido |
| UT-22 E2E sprint A → retorno → sprint B conservando historial | Cumplido en local |
| UT-22 colección Postman/Insomnia sanitizada | Entregada en [`postman-i3.json`](postman-i3.json) |
| UT-22 evidencia visual responsive | **Pendiente**: faltan capturas a 375, 768 y 1440 px |
| UT-24 despliegue y verificación en Azure | **Pendiente**: no hay recursos aprobados ni provisionados |

## Decisiones que quedan para el equipo

1. **Cookie con CSRF y despliegue en dominios distintos.** La sesión actual funciona en local por el proxy de Angular. En Azure, frontend y API quedan en dominios distintos y hace falta `SameSite=None; Secure` con CORS `credentials`. Hay que resolverlo antes de UT-24. Detalle en [desviaciones](../api/deviations.md#1-sesión-cookie-con-csrf-no-token-bearer).
2. **`POST /tickets/:id/status` frente a `PUT /sprints/:id/status`.** Los dos módulos usan verbos distintos para la misma idea. Unificar es un cambio de I2 que rompe su frontend: se decide en conjunto.
3. **422 frente a 409 en transiciones inválidas.** Tickets devuelve 422, sprints devuelve 409.
4. **Equipo Scrum global y participantes de sprint conviven.** No se sustituyen: `teams` dice quién está en el equipo, `sprint_members` dice quién participó en cada ciclo y con qué rol.

## Defectos encontrados y corregidos

- La respuesta del alta de sprint omitía `startedAt` y `closedAt` porque no se asignaban de forma explícita, con lo que el alta devolvía una forma distinta a la de una lectura posterior. Corregido asignándolos en el servicio.

## Nota sobre el entorno de esta verificación

La primera pasada se hizo sobre un MySQL 8.0 levantado a mano, por un error de búsqueda: el archivo de Docker Compose del proyecto se llama `compose.yaml`, no `docker-compose.yml`, y se dio por ausente. **Sí existe y está versionado**; `npm run db:up` y `scripts/prepare-test-db.mjs` funcionan sin cambios.

Todo se volvió a comprobar sobre el entorno oficial del equipo, MySQL 8.4 y Mailpit desde `compose.yaml`: las migraciones de sprints se aplican correctamente, incluida la columna generada que sostiene el índice único de participación activa, y las 34 pruebas siguen en verde.
