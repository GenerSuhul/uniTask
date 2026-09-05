# Desviaciones entre el contrato UT-03 y el código integrado

Registrado por I3 (@EgarciaR04) el 2026-09-04, al implementar UT-18 a UT-21 sobre la base que I1 e I2 integraron en `main`.

El [contrato](rest-contract.md) se redactó antes de que existiera código. Al programar, varias decisiones ya estaban tomadas en la implementación de I1 e I2. **Manda el código integrado**: cambiar la API de otro módulo por coherencia con un documento habría roto su frontend sin aportar nada. Este archivo deja constancia de dónde difieren y por qué, para que nadie lea el contrato como si describiera la API real.

## 1. Sesión: cookie con CSRF, no token Bearer

El contrato proponía un token opaco `Authorization: Bearer`. I1 implementó **sesión por cookie con protección CSRF** (`@adonisjs/shield`, `enableXsrfCookie`): el cliente pide `GET /auth/csrf` y envía el valor de la cookie `XSRF-TOKEN` en la cabecera `x-xsrf-token` en cada `POST`, `PUT` y `DELETE`.

Es una decisión válida y funciona porque en local el frontend consume la API a través del proxy de Angular, con lo que comparten origen. **Tiene una consecuencia para el despliegue**: en Azure el frontend queda en Static Web Apps y la API en App Service, es decir dominios distintos, y una cookie de sesión entre sitios exige `SameSite=None; Secure` más CORS con `credentials`. Está anotado como riesgo en [el plan Azure](../../infra/azure/operations.md#4-https-y-cors) y hay que resolverlo antes de UT-24.

## 2. Cambio de estado del ticket: `POST`, no `PUT`

El contrato definía `PUT /tickets/:id/status`. I2 implementó `POST /tickets/:id/status`. Los sprints usan `PUT /sprints/:id/status`, que sí sigue el contrato.

Queda una inconsistencia entre módulos. No afecta al requisito del docente, que exige que los cuatro verbos aparezcan en la API y se cumple de sobra. Si el equipo quiere unificar, el cambio es de I2 y rompe su frontend, así que se decide en conjunto y no por iniciativa de I3.

## 3. Transiciones de ticket más permisivas

El contrato proponía que `finalizado` fuera terminal y que `rechazado` solo volviera a `por_hacer`. El código de I2 permite:

| Desde | Hacia (implementado) | Hacia (contrato) |
|---|---|---|
| `rechazado` | `por_hacer`, `en_proceso` | `por_hacer` |
| `finalizado` | `por_hacer` | ninguna |

Es decir, **la reapertura de tickets finalizados ya está implementada**, que era la primera decisión abierta de la [matriz de permisos](permissions-matrix.md#7-decisiones-abiertas). Queda resuelta de hecho. El cierre de sprint respeta esta regla: solo conserva los tickets que están en `finalizado` en ese momento.

## 4. Errores de transición: 422 en tickets, 409 en sprints

I2 devuelve `422 INVALID_STATE_TRANSITION` para una transición de ticket no permitida. El contrato pedía 409, con el criterio de que 422 es "el campo está mal escrito" y 409 es "el estado actual no lo admite".

Los sprints devuelven **409** (`INVALID_TRANSITION`, `ALREADY_CLOSED`), siguiendo el contrato. La diferencia está registrada; unificar es una decisión de equipo.

## 5. Paginación: sin `per_page`, y `meta` con otros nombres

El contrato definía `?page=&per_page=` y `meta` con `page`, `per_page`, `total`, `last_page`. La implementación usa la serialización estándar de Lucid: `meta` trae `currentPage`, `perPage`, `lastPage`, `total`, y el tamaño de página es fijo (15 en tickets y sprints, 10 en usuarios). No hay parámetro para cambiarlo.

Los endpoints de I3 siguen esa misma forma por coherencia, no la del contrato.

## 6. Filtros: `search`, no `q`; `sort` con nombres compuestos

El contrato definía `?q=` y `?sort=campo` / `?sort=-campo`. La implementación usa `?search=` y `?sort=created_at_desc` con una lista cerrada de valores permitidos. Los endpoints de I3 adoptan esa convención.

## 7. Envoltura de error: `fields`, no `details`

El contrato definía `error.details` como arreglo de `{field, rule, message}`. El manejador de I1 devuelve `error.fields` con la forma nativa de VineJS. Los códigos de error sí se respetan.

## 8. Nomenclatura JSON: `camelCase`, no `snake_case`

El contrato pedía `snake_case` en las claves. La implementación serializa en `camelCase`, que es el valor por defecto de Lucid. Es más natural para el cliente Angular y no aporta nada revertirlo.

## 9. Equipo Scrum global (UT-25) frente a participantes de sprint

Después de escribirse el contrato, I1 añadió `/teams` con `team_members`: un equipo Scrum **global**, sin rol por miembro. Los sprints de I3 mantienen su propia tabla `sprint_members` **con rol por sprint** (`sprint_role`), porque el requisito pide que la participación sea por sprint y quede como historial cuando el sprint cierra.

No son lo mismo y no se sustituyen: `teams` dice quién está en el equipo; `sprint_members` dice quién participó en cada ciclo y con qué rol. Un mismo usuario puede ser Scrum Master en un sprint y desarrollador en otro.

## 10. Lo que sí se implementó tal como se acordó

Para que la lista anterior no dé una impresión equivocada, esto del contrato se cumple:

- Los cuatro verbos sobre recursos reales, sin `PATCH`.
- El borrado no destruye trazabilidad: el historial no expone `PUT` ni `DELETE`, y las participaciones de sprint se cierran, no se borran.
- Un ticket tiene como máximo una participación activa, garantizado en base de datos con columna generada más índice único, no solo en el servicio.
- `startedAt` y `closedAt` los fija el servidor y ningún endpoint los escribe.
- Un sprint invisible responde 404 y no 403.
- El cierre de sprint es una sola transacción; las notificaciones salen después del commit.
- Códigos 409 con `DUPLICATE_MEMBER`, `TICKET_ALREADY_IN_SPRINT` y `ALREADY_CLOSED` tal como estaban definidos.
