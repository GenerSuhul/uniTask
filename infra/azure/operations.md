# Operación: secretos, red, migraciones, respaldo y reversión — UT-23

Responsable: I3, Erik (@EgarciaR04). Estado: **procedimientos definidos, no ejecutados**.

## 1. Regla general

Todo lo que aquí se describe asume que los recursos ya existen. Ninguno existe. Estos procedimientos se validan la primera vez durante UT-24 y sus resultados se registran en [la verificación](../../docs/qa/azure-verification.md).

## 2. Superficie pública

| Componente | Expuesto a | Protocolo |
|---|---|---|
| Static Web App | Internet | HTTPS, forzado por el servicio |
| App Service | Internet | HTTPS obligatorio, TLS 1.2 mínimo, redirección desde HTTP |
| MySQL | Sólo las IP de salida del App Service | TLS obligatorio |

MySQL **no** es accesible desde Internet. Un desarrollador que necesite conectarse añade su IP al firewall de forma temporal y la retira al terminar; no se deja una regla permanente con la IP de casa de nadie.

No se usa la regla `0.0.0.0` de "permitir el acceso de servicios de Azure": pese al nombre, permite conexiones desde cualquier recurso de cualquier suscripción de Azure, no sólo de la nuestra.

## 3. Gestión de secretos

Dónde vive cada cosa:

| Secreto | Ubicación | Quién lo conoce |
|---|---|---|
| `APP_KEY` de Adonis | Configuración del App Service | Nadie lo copia fuera de ahí |
| Contraseña del usuario de aplicación de MySQL | Configuración del App Service | Se genera al crear el usuario y no se comparte por chat |
| Contraseña del usuario de migración de MySQL | Variable secreta del pipeline | Sólo el pipeline y quien administra la base |
| Credenciales SMTP del sandbox | Configuración del App Service | Sandbox, no correo real |
| Token de despliegue del Static Web App | Variable secreta del pipeline | Se puede regenerar desde el portal si se filtra |

Reglas:

- **Ningún secreto entra al repositorio.** `.env.example` contiene únicamente nombres de variable y valores de ejemplo evidentemente falsos.
- Ningún secreto se envía por chat, correo ni captura de pantalla. Si uno se comparte por accidente, se rota: cambiar el valor, no confiar en que nadie lo vio.
- El bundle del frontend sólo lleva `API_BASE_URL`. Antes de publicar, se busca en la salida compilada cualquier rastro de contraseña o cadena de conexión; si aparece algo, el despliegue se detiene.
- Los registros de la aplicación no imprimen cuerpos de petición ni cabeceras `Authorization`.
- Se decidió **no** usar Azure Key Vault: añade costo y una dependencia más para el alcance de un ejercicio. La configuración del App Service ya cifra los valores en reposo y los enmascara en el portal. Queda registrado como la alternativa elegida de forma consciente, no como un olvido.

Rotación: si un secreto se expone, el orden es cambiar el valor en Azure, reiniciar el App Service, verificar `GET /health` y sólo entonces invalidar el valor viejo si el servicio lo permite.

## 4. HTTPS y CORS

- El backend permite exactamente un origen: la URL del Static Web App, en `CORS_ORIGIN`. No `*`, ni siquiera temporalmente "para probar". Un CORS abierto en un backend con sesión es un fallo de seguridad, no una comodidad.
- Métodos permitidos: `GET, POST, PUT, DELETE, OPTIONS`. Cabeceras: `Authorization, Content-Type`.
- Mientras la sesión sea por token Bearer, `credentials` no se habilita.
- Orden importante de despliegue: el Static Web App se crea **después** que el App Service, y en cuanto se conoce su URL definitiva se actualiza `CORS_ORIGIN` y se reinicia el backend. Hasta entonces el frontend recibirá errores de CORS; es esperado, no un fallo.
- El backend confía en `X-Forwarded-Proto` de App Service para generar enlaces absolutos con `https`.

### Riesgo abierto: la sesión es por cookie, y en Azure los dominios son distintos

Este plan se redactó suponiendo sesión por token `Bearer`. La implementación integrada en `main` usa **sesión por cookie con protección CSRF** (ver [desviaciones](../../docs/api/deviations.md#1-sesión-cookie-con-csrf-no-token-bearer)). En local funciona porque Angular sirve la API a través de su proxy y comparten origen.

En Azure no comparten origen: el frontend queda en `*.azurestaticapps.net` y la API en `*.azurewebsites.net`. Una cookie de sesión entre sitios exige:

- `SameSite=None; Secure` en la cookie de sesión y en la cookie XSRF.
- CORS con `credentials: true` y el origen exacto del frontend, nunca `*` (el navegador rechaza la combinación de comodín y credenciales).
- Que el cliente Angular envíe `withCredentials: true` en cada petición.

**Hay que resolverlo y probarlo antes de UT-24.** Es el punto más probable de fallo del despliegue: en local no se manifiesta. Las alternativas, en orden de preferencia: publicar frontend y API bajo el mismo dominio usando el proxy de rutas de Static Web Apps, lo que elimina el problema de raíz; o ajustar las cookies como se describe arriba. La decisión corresponde al equipo junto con I1, dueño de la autenticación.

## 5. Migraciones

Las migraciones de Lucid son la única fuente del esquema. No se ejecuta SQL manual contra la base de Azure.

Procedimiento:

1. Ejecutarlas primero en local contra una base vacía, y comprobar que suben y bajan (`migration:run` y `migration:rollback`).
2. En Azure, ejecutarlas con el **usuario de migración**, que tiene `CREATE, ALTER, DROP, INDEX, REFERENCES` sobre la base `unitask`. El usuario de la aplicación no tiene esos permisos: si el backend es comprometido, no puede alterar el esquema.
3. Ejecutarlas **antes** de publicar el frontend nuevo, para que la interfaz no llegue antes que las tablas que necesita.
4. Verificar el esquema y ejecutar `GET /health`.

Seeders: sólo los de datos base (roles y usuarios de demostración con contraseñas generadas en el momento, nunca versionadas). Los seeders no se ejecutan de nuevo sobre una base con datos reales de la demostración.

Reversibilidad: cada migración debe tener su `down` funcional. Una migración que no se puede revertir convierte cualquier error en una restauración desde copia de seguridad.

Sobre migraciones destructivas: eliminar una columna con datos no es reversible aunque el `down` la vuelva a crear, porque los datos no vuelven. Este proyecto no debería necesitarlas; si aparece una, se avisa al equipo y se hace copia de seguridad manual antes.

## 6. Copias de seguridad

| Aspecto | Configuración |
|---|---|
| Automáticas | MySQL Flexible Server las hace por defecto |
| Retención | 7 días. Suficiente para el ciclo del proyecto y sin costo adicional mientras el respaldo no exceda el tamaño de la base |
| Redundancia | Local. La geográfica encarece y no aplica a una demostración |
| Restauración | Punto en el tiempo, dentro de la ventana de retención |
| Copia manual | `mysqldump` antes de cualquier operación de riesgo, guardado **fuera** del repositorio |

Advertencia sobre la restauración a un punto en el tiempo en Flexible Server: **crea un servidor nuevo**, no sobrescribe el existente. Después de restaurar hay que actualizar `DB_HOST` en el App Service y volver a aplicar las reglas de firewall. Es un procedimiento de varios minutos, no un botón instantáneo; conviene haberlo leído antes de necesitarlo.

Un respaldo que nunca se ha restaurado no es un respaldo comprobado. Durante UT-24 se hace una restauración de prueba y se registra el resultado.

## 7. Reversión

Por componente, del más simple al más costoso.

### Frontend

Volver a desplegar el artefacto anterior desde el pipeline. Como el bundle es estático y no tiene estado, la reversión es inmediata y sin efectos secundarios.

### Backend

Si el plan de App Service admite ranuras de despliegue, se publica en una ranura de preparación, se verifica `GET /health` y se intercambia. Revertir es volver a intercambiar: cuestión de segundos.

Si no hay ranuras disponibles en el plan B1, se vuelve a desplegar el artefacto anterior desde el pipeline. Por eso Build publica artefactos versionados: siempre existe el paquete anterior.

### Base de datos

Es la parte cara y por eso se decide antes, no durante el incidente.

1. Si el problema es de código y el esquema no cambió: revertir sólo el backend. La base no se toca.
2. Si una migración causó el problema y su `down` es correcto: `migration:rollback` y volver a desplegar el backend anterior.
3. Si el `down` no es fiable o hubo pérdida de datos: restauración a un punto en el tiempo, con el cambio de `DB_HOST` que implica.

**Regla de orden**: al revertir se va en sentido inverso al despliegue. Primero el frontend, luego el backend, la base de datos al final y sólo si es imprescindible.

Antes de cada despliegue con migraciones se anota qué migración es la última aplicada. Sin ese dato, revertir es adivinar.

## 8. Verificación posterior al despliegue

Después de cada publicación, en este orden:

1. `GET /health` devuelve 200.
2. Inicio de sesión desde el frontend publicado, no desde Postman.
3. Una operación de escritura de cada módulo: crear ticket, crear sprint, vincular ticket.
4. El flujo de trazabilidad: cerrar sprint con un ticket pendiente y comprobar que vuelve al backlog conservando el historial.
5. Un caso negativo: acceso denegado a un recurso ajeno.
6. Un correo del sandbox recibido.

Si alguno falla, se revierte. No se deja "para arreglarlo mañana" un despliegue a medias.

## 9. Riesgos operativos registrados

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Las IP de salida del App Service cambian al escalar el plan | El backend deja de conectar a MySQL | No escalar sin actualizar el firewall; comprobar `GET /health` después de cualquier cambio de plan |
| `CORS_ORIGIN` no actualizado tras crear el Static Web App | El frontend no puede llamar a la API | Está en el paso 8 del orden de despliegue |
| Migración ejecutada con el usuario de aplicación | Falla por permisos | Usuario de migración separado y documentado |
| Recursos encendidos después de la entrega | Gasto no previsto | Alerta de presupuesto y borrado del grupo de recursos |
| Servidor MySQL detenido para ahorrar y no reanudado | La demostración falla en vivo | Comprobar `GET /health` al menos un día antes de la presentación |
| El pipeline no puede ejecutarse por falta de cuota de agentes | No hay despliegue automatizado el día de la entrega | Solicitar el nivel gratuito con antelación; tener el procedimiento manual documentado como respaldo |
