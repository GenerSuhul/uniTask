# Verificación del despliegue en Azure — preparada en UT-23, se ejecuta en UT-24

Responsable: I3, Erik (@EgarciaR04). Issue [#24](https://github.com/GenerSuhul/uniTask/issues/24).

Estado: **lista de comprobación preparada; ninguna casilla ejecutada**. No hay despliegue. Se rellena durante UT-24 sobre la URL real, con el equipo presente.

Regla del criterio de la Issue: **no se marca terminado si sólo funciona en local**. Una casilla marcada significa "verificado en la URL publicada", no "debería funcionar".

## Cómo registrar la evidencia

Para cada bloque: qué se hizo, qué se esperaba, qué ocurrió y la captura o la respuesta JSON. Sanitizado: sin tokens, sin cabeceras `Authorization`, sin contraseñas, sin correos reales de terceros. Los identificadores de recurso de Azure y las URL públicas sí se pueden incluir.

## 1. Infraestructura

- [ ] El grupo de recursos existe y contiene exactamente los cuatro recursos planificados.
- [ ] La alerta de presupuesto está configurada y activa.
- [ ] Los tres servicios están en la misma región.
- [ ] `GET /health` sobre la URL del App Service devuelve 200.
- [ ] `HTTPS Only` está activo: una petición HTTP redirige a HTTPS.
- [ ] El firewall de MySQL sólo permite las IP de salida del App Service; no existe la regla `0.0.0.0`.
- [ ] Una conexión a MySQL sin TLS es rechazada.

## 2. Configuración y secretos

- [ ] El bundle publicado del frontend no contiene contraseñas, cadenas de conexión ni `APP_KEY`. Verificado buscando en la salida compilada.
- [ ] `CORS_ORIGIN` del backend es exactamente la URL del Static Web App, no `*`.
- [ ] Una petición a la API desde un origen distinto es rechazada por CORS.
- [ ] Las variables secretas aparecen enmascaradas en el portal y en los registros del pipeline.
- [ ] El repositorio no contiene ningún `.env` ni valor real.

## 3. Esquema y datos

- [ ] Las migraciones se ejecutaron contra la base de Azure con el usuario de migración.
- [ ] El esquema resultante coincide con el acordado en UT-02.
- [ ] Los seeders crearon los tres roles y los usuarios de demostración.
- [ ] El usuario de aplicación **no** puede alterar el esquema: un intento de `CREATE TABLE` falla por permisos.
- [ ] Existe una copia de seguridad automática y su ventana de retención es la planificada.
- [ ] Se hizo una restauración de prueba y quedó registrado el tiempo que tomó.

## 4. Autenticación — con I1

- [ ] Inicio de sesión desde el frontend publicado, no desde Postman.
- [ ] Credenciales inválidas devuelven 401 con mensaje genérico, sin distinguir si el correo existe.
- [ ] Cierre de sesión invalida el token en servidor: reutilizarlo devuelve 401.
- [ ] Un token vencido devuelve 401 `SESSION_EXPIRED` y el frontend redirige sin perder los datos escritos.
- [ ] Se recibió el correo de recuperación de contraseña en el buzón de sandbox.
- [ ] El enlace de recuperación funciona una sola vez.

## 5. Tickets — con I2

- [ ] Crear un ticket desde el frontend publicado; persiste tras recargar.
- [ ] Asignar un responsable; llega el correo `ticket.assigned`.
- [ ] Cambiar el estado con comentario; el historial registra actor, fecha UTC, estado anterior y nuevo.
- [ ] Una transición no permitida devuelve 409 `INVALID_TRANSITION`.
- [ ] Un `POST /tickets` con título vacío devuelve 422 y el error se ve en la interfaz.
- [ ] `DELETE` de un ticket lo retira de los listados y conserva su historial.

## 6. Sprints, backlog y tablero — I3

- [ ] Crear un sprint y agregar participantes con rol PO, SM y desarrollador.
- [ ] Agregar un participante duplicado devuelve 409 `DUPLICATE_MEMBER`.
- [ ] Vincular tickets del backlog al sprint A.
- [ ] Vincular un ticket ya vinculado devuelve 409 `TICKET_ALREADY_IN_SPRINT`.
- [ ] Iniciar el sprint: `started_at` lo fija el servidor y llega el correo `sprint.started`.
- [ ] El tablero muestra las cuatro columnas con datos reales, incluidas las vacías.
- [ ] Cerrar el sprint A con al menos un ticket pendiente y uno finalizado.
- [ ] El pendiente volvió al backlog con `returned_from_sprint` apuntando al sprint A.
- [ ] El finalizado **no** volvió al backlog.
- [ ] Cerrar de nuevo el sprint A devuelve 409 `ALREADY_CLOSED`.
- [ ] El ticket devuelto se vincula al sprint B y `GET /tickets/:id/sprints` muestra **ambas** participaciones con sus fechas.
- [ ] El historial del ticket en el sprint A sigue intacto después de pasar al B.
- [ ] El dashboard muestra conteos reales que coinciden con lo anterior.

## 7. Permisos — con I1

- [ ] Una petición sin sesión devuelve 401.
- [ ] Un desarrollador que intenta crear un sprint recibe 403.
- [ ] Un desarrollador que consulta un sprint ajeno recibe 404, no 403.
- [ ] Un usuario que intenta cambiar su propio rol recibe 403.
- [ ] Ocultar el botón en Angular no es lo que impide la acción: la petición directa a la API también falla.

## 8. Interfaz

- [ ] Backlog, sprints, tablero y dashboard siguen la [guía UI](../ui/README.md).
- [ ] Capturas a 375, 768 y 1440 px sin desbordamiento horizontal.
- [ ] Estados de carga, vacío y error presentes en las cuatro pantallas.
- [ ] Los estados se distinguen por texto además de por color.
- [ ] Operación por teclado con foco visible.

## 9. Cierre

- [ ] La colección Postman o Insomnia sanitizada está adjunta y apunta a la URL real.
- [ ] Todas las evidencias están en el PR y enlazan su Issue.
- [ ] La fecha de borrado de los recursos está acordada y anotada.
- [ ] Los pendientes conocidos están listados de forma explícita, no omitidos.
