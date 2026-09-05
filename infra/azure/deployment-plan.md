# Plan de despliegue en Azure — UT-23

Responsable: I3, Erik (@EgarciaR04). Issue [#23](https://github.com/GenerSuhul/uniTask/issues/23).

Estado: **plan aprobado en documento; nada provisionado**. No existe suscripción configurada, grupo de recursos, ni recurso creado. Ninguna acción de este plan se ejecuta antes de la aprobación de costos descrita en [costos y aprobación](costs.md).

Dependencias todavía abiertas: UT-01 fija versiones de Node y AdonisJS, UT-04 fija la versión de Angular. Este plan deja marcados con **(pendiente UT-01/UT-04)** los valores que dependen de esas decisiones; el resto no espera a nadie.

## 1. Arquitectura de destino

    Navegador
        |
        | HTTPS
        v
    Azure Static Web Apps  ------ Angular compilado (estático)
        |
        | HTTPS + Bearer token, CORS restringido al dominio del frontend
        v
    Azure App Service (Linux) --- AdonisJS
        |
        | TLS obligatorio, sólo desde la VNet/regla de firewall del App Service
        v
    Azure Database for MySQL - Flexible Server

Un único backend y una única base de datos, como fija [la arquitectura](../../docs/architecture/README.md). No hay microservicios ni una base por integrante.

Decisión: el frontend **no** usa la función de API integrada de Static Web Apps (Azure Functions). El backend es AdonisJS en App Service, que es lo que el proyecto exige demostrar. Static Web Apps se usa sólo como hosting estático con CDN y HTTPS.

## 2. Servicios y configuración

### 2.1 Azure Static Web Apps — frontend Angular

| Aspecto | Valor previsto |
|---|---|
| Plan | Free para la demo; Standard sólo si se requiere dominio propio o autenticación integrada |
| Contenido | Salida de `ng build --configuration production` |
| Carpeta de salida | `apps/frontend/dist/<nombre-app>/browser` (pendiente UT-04: el nombre y si la versión de Angular emite `/browser`) |
| Rutas | Fallback SPA a `index.html` para todas las rutas que no sean archivo, salvo `/assets/*` |
| HTTPS | Incluido y forzado por el servicio; sin configuración adicional |
| Variables | Sólo configuración **pública**: `API_BASE_URL`. Se inyecta en tiempo de build, no en ejecución |

Archivo `staticwebapp.config.json` previsto en la raíz publicada:

    {
      "navigationFallback": {
        "rewrite": "/index.html",
        "exclude": ["/assets/*", "*.{css,js,ico,png,svg,woff,woff2}"]
      },
      "globalHeaders": {
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "strict-origin-when-cross-origin"
      }
    }

El frontend no contiene secretos. Todo lo que se compila en el bundle es público por definición: cualquier cadena que no pueda verse en el navegador no va ahí.

### 2.2 Azure App Service — backend AdonisJS

| Aspecto | Valor previsto |
|---|---|
| Sistema operativo | Linux |
| Runtime | Node LTS (pendiente UT-01: la versión mayor exacta) |
| Plan | B1 Basic para la demo; F1 Free no sirve porque no admite Always On ni certificados de conexión estables |
| Arranque | `node build/bin/server.js` sobre la salida de `node ace build --production` (pendiente UT-01: confirmar la ruta de salida de la versión elegida) |
| Puerto | El proceso escucha en `process.env.PORT`; App Service lo inyecta. No fijar 3333 en producción |
| Always On | Activado, para que el chequeo de salud no despierte la instancia en cada petición |
| Chequeo de salud | Ruta `/health` definida en el [contrato REST](../../docs/api/conventions.md#13-salud) |
| HTTPS | `HTTPS Only` activado; redirección de HTTP a HTTPS |
| TLS mínimo | 1.2 |
| Registros | Diagnóstico de aplicación en sistema de archivos, retención 7 días; sin volcar cuerpos de peticiones |

`NODE_ENV=production`. El backend confía en la cabecera `X-Forwarded-Proto` que agrega App Service para saber que la petición llegó por HTTPS.

### 2.3 Azure Database for MySQL — Flexible Server

| Aspecto | Valor previsto |
|---|---|
| Tipo | Flexible Server, no Single Server (en retiro) |
| Versión | MySQL 8.0 |
| Cómputo | Burstable B1ms, 1 vCore, 2 GiB |
| Almacenamiento | 20 GiB, el mínimo; crecimiento automático activado |
| Alta disponibilidad | Desactivada. Duplica el costo y la demo no la necesita |
| Conexión | TLS obligatorio (`require_secure_transport = ON`) |
| Acceso público | Activado con reglas de firewall, no abierto a Internet |
| Zona horaria | UTC. Las fechas se guardan en UTC según el contrato |
| Juego de caracteres | `utf8mb4`, colación `utf8mb4_0900_ai_ci` |

Acceso de red: la opción correcta es integración con red virtual (acceso privado), pero exige VNet y encarece el ejercicio. **Decisión para la demo**: acceso público con firewall que permite únicamente las IP de salida del App Service más, temporalmente y sólo cuando haga falta, la IP del integrante que ejecuta migraciones. La regla `0.0.0.0` "permitir servicios de Azure" **no** se usa: abre el servidor a cualquier recurso de cualquier suscripción de Azure.

Las IP de salida del App Service se leen en el portal (`Propiedades > IP de salida`) y se registran en el firewall. Cambian al escalar el plan; queda anotado como riesgo operativo en [operaciones](operations.md).

### 2.4 Nomenclatura y grupo de recursos

Todo en un único grupo de recursos, en una única región, para que borrarlo elimine el gasto por completo.

| Recurso | Nombre previsto |
|---|---|
| Grupo de recursos | `rg-unitask-demo` |
| Región | `East US 2` — de las más baratas y con disponibilidad de los tres servicios. Confirmar contra la suscripción real antes de crear |
| Static Web App | `swa-unitask-web` |
| Plan de App Service | `asp-unitask-api` |
| App Service | `app-unitask-api` |
| MySQL Flexible Server | `mysql-unitask-db` |
| Base de datos | `unitask` |

Los tres servicios en la misma región: cruzar regiones añade latencia en cada consulta y costo de salida de datos.

## 3. Configuración por entorno

Tres entornos, con la misma forma y distintos valores.

| Entorno | Frontend | Backend | Base de datos |
|---|---|---|---|
| Local | `ng serve` en `localhost:4200` | `node ace serve` en `localhost:3333` | MySQL local o contenedor |
| Demo (Azure) | Static Web Apps producción | App Service `app-unitask-api` | `mysql-unitask-db`, base `unitask` |
| Pruebas | No aplica | Proceso de pruebas local | Base `unitask_test`, se recrea en cada ejecución |

No se crea un entorno de staging en Azure: duplicaría el costo. La validación previa se hace con las **ranuras de despliegue** del App Service si el plan lo permite, o localmente contra el build de producción.

### Variables del backend (App Service > Configuración)

| Variable | Ejemplo | Secreto |
|---|---|---|
| `NODE_ENV` | `production` | No |
| `PORT` | inyectado por App Service | No |
| `HOST` | `0.0.0.0` | No |
| `APP_KEY` | generado por Adonis | **Sí** |
| `DB_HOST` | `mysql-unitask-db.mysql.database.azure.com` | No |
| `DB_PORT` | `3306` | No |
| `DB_USER` | usuario de aplicación | No |
| `DB_PASSWORD` | — | **Sí** |
| `DB_DATABASE` | `unitask` | No |
| `DB_SSL` | `true` | No |
| `CORS_ORIGIN` | URL del Static Web App | No |
| `SESSION_TTL_HOURS` | `8` | No |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` | según proveedor sandbox | No / No / No |
| `SMTP_PASSWORD` | — | **Sí** |

Los nombres definitivos los fija UT-01; esta tabla es la lista de lo que el despliegue debe poder configurar. Ninguna variable con valor real se versiona: `.env.example` mantiene sólo la forma.

### Variables del frontend

Sólo `API_BASE_URL`, con la URL pública del App Service. Es pública y viaja en el bundle. El frontend **nunca** recibe credenciales de base de datos, claves SMTP ni `APP_KEY`; si alguna de esas aparece en el bundle, el despliegue se detiene.

## 4. Orden de despliegue

El orden importa: cada paso depende del anterior.

1. Crear grupo de recursos y MySQL Flexible Server.
2. Crear la base `unitask` y el usuario de aplicación con permisos mínimos: `SELECT, INSERT, UPDATE, DELETE` sobre `unitask.*`. Nada de `GRANT ALL` ni acceso a otras bases. Para migraciones se usa un usuario distinto con `CREATE, ALTER, DROP, INDEX, REFERENCES` sobre esa base.
3. Crear plan de App Service y App Service; configurar variables, `HTTPS Only`, Always On y chequeo de salud.
4. Registrar las IP de salida del App Service en el firewall de MySQL.
5. Desplegar el backend y verificar `GET /health` en 200.
6. Ejecutar migraciones y seeders contra la base de Azure con el usuario de migración. Verificar el esquema.
7. Crear el Static Web App con `API_BASE_URL` apuntando al App Service.
8. Configurar `CORS_ORIGIN` en el backend con la URL definitiva del Static Web App y reiniciar.
9. Verificación funcional completa, descrita en [la lista de verificación de UT-24](../../docs/qa/azure-verification.md).

Los pasos 1 a 4 no se ejecutan hasta que exista la aprobación de costos.

## 5. Qué queda fuera de este plan

- Dominio propio y certificado personalizado. Se usan los dominios que asigna Azure.
- Azure Key Vault. Para el alcance del ejercicio, la configuración de App Service es suficiente y se documenta como la alternativa elegida en [operaciones](operations.md#3-gestión-de-secretos).
- Application Insights. Se usa el registro de diagnóstico del App Service; activar Insights añade costo y no lo pide el requisito.
- Escalado automático, CDN adicional y alta disponibilidad de base de datos.
- Contenedores. AdonisJS se publica como aplicación Node, no como imagen; es un paso menos que puede fallar en la demo.

Quedan registrados como fuera de alcance de forma explícita para que no se lean como olvidos.

## 6. Documentos relacionados

| Documento | Contenido |
|---|---|
| [Azure Pipelines](pipelines.md) | Concepto, etapas, secretos, aprobaciones y su diferencia con GitHub Actions |
| [Costos y aprobación](costs.md) | Estimación mensual, supuestos y qué se aprueba antes de provisionar |
| [Operaciones](operations.md) | Secretos, HTTPS/CORS, migraciones, copias de seguridad y reversión |
