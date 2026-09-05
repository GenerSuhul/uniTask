# Entorno y verificación local de I1

Fecha: 2026-09-04. Rama: `codex/i1-fundacion-auth`. Incluye la integración auditada de I2; no representa una entrega completa de I3, Azure o documentos académicos.

## Entorno aislado

MySQL 8.4 y Mailpit se ejecutan con `compose.yaml`, proyecto Docker `unitask`. Puertos enlazados exclusivamente a loopback: 3308 (MySQL), 1025 (SMTP), 8025 (buzón). No se modificaron SQL Server, PostgreSQL, otros contenedores ni servicios de Windows. Volumen `unitask_mysql_data` persiste entre reinicios.

Node 24.20 portable en esta laptop; no reemplaza Node global. En PowerShell, para esta terminal solamente:

```powershell
$nodeDir = Join-Path $env:LOCALAPPDATA 'uniTask/tools/node-v24.20.0-win-x64'
$env:PATH = "$nodeDir;$env:PATH"
```

Después seguir README. `npm run setup` no sobrescribe secretos existentes; genera `.env`, `apps/backend/.env` y `.local/ACCESO-LOCAL.txt`. Nunca publicar estos archivos. El seed crea roles y la cuenta Gener solo si no existe; no restaura una contraseña cambiada. La contraseña inicial sirve solo en desarrollo; recuperación por Mailpit permite cambiarla.

## Evidencia comprobada

- Angular compiló en producción y se abrió en navegador en `http://localhost:5174`; 2 pruebas Vitest aprobadas.
- Navegador: login con Gener y flujo real de tickets: crear, cambiar estado, comentar y comprobar historial. Modal con foco inicial y cierre por `Escape`; consola sin excepciones.
- Vista de detalle comprobada en 1440×900, 768×900 y 375×812, sin desbordamiento horizontal. Evidencia en `docs/qa/evidence/`.
- Auditoría automatizada WCAG 2 A/AA con axe-core: 0 violaciones después de corregir los contrastes de texto secundario. Quedaron 6 elementos como revisión manual/incompleta por iconos y fondos parcialmente superpuestos.
- Migraciones y seed ejecutados desde cero en MySQL aislado `unitask_test`; backend `lint`, TypeScript y build de producción aprobados.
- Backend: 21/21 pruebas Japa aprobadas, incluida identidad, CSRF, expiración de sesión/token, permisos de rol/recurso, equipo Scrum, notificaciones y CRUD/historial de tickets.
- `npm run test:local`: 31 respuestas verificadas contra Angular → Adonis → MySQL; login válido/inválido, CSRF, anónimo 401, rol insuficiente 403, validación 422, duplicado 409, crear/consultar/buscar/actualizar/desactivar usuario, cambio de contraseña, revocación, correo real en Mailpit, reset y rechazo de reutilización de token.
- La prueba crea una cuenta QA única y la deja inactiva; no borra usuarios ni trunca tablas. Los correos QA quedan en el buzón local. No es una suite para producción.

## Contrato implementado I1

Prefijo `/api/v1`; éxito con recurso `{ data: ... }`, mensajes `{ message: ... }`, errores `{ error: { code?, message, fields? } }`. Lista usuarios devuelve `{ data, meta }` de Lucid. Contraseñas y versión interna de sesión nunca se serializan.

| Método | Ruta | Acceso |
|---|---|---|
| GET | /auth/csrf | Público; inicializa cookie XSRF |
| POST | /auth/login | Público con CSRF y límite de intentos |
| POST | /auth/forgot-password, /auth/reset-password | Público con CSRF y límite |
| GET | /auth/me | Autenticado |
| POST | /auth/logout, /auth/change-password | Autenticado + CSRF |
| PUT | /profile | Perfil de la sesión, no ID del cliente |
| GET | /roles | Autenticado |
| GET, POST | /users | Product Owner |
| GET, PUT, DELETE | /users/:id | Product Owner |
| GET | /teams | Autenticado |
| POST, PUT, miembros | /teams/* | Product Owner |
| GET, PUT | /notifications/* | Solo la sesión propietaria |

`DELETE` es baja lógica para mantener futuras referencias de tickets. El usuario no puede desactivarse ni quitarse su propio rol. Cambio de contraseña, reset, cambio de rol/email y desactivación revocan sesiones mediante `authVersion`. Reset usa token aleatorio de 32 bytes; almacena SHA256, vence a los 30 minutos y se consume dentro de una transacción con bloqueo. Contraseñas usan el hash scrypt de Adonis.

## Trabajo que no se debe marcar como terminado

- Los permisos por recurso de usuarios y tickets están integrados y probados. Los permisos y pruebas de sprints esperan I3.
- CI/CD y despliegue Azure no están ejecutados ni certificados; no se provisionaron recursos de pago.
- Pruebas con lector de pantalla, concurrencia multiinstancia y recuperación ante caída de SMTP siguen pendientes. El rate limiter actual es por proceso: para producción compartida requiere almacenamiento común y configuración de proxies confiables.
- SMTP local solo captura correo. Producción requiere proveedor, secretos, TLS y estrategia de entrega/reintentos.
- El documento académico, diapositivas y cuestionario siguen para la etapa final.

La guía UI influyó en paleta azul/dorado, fondo papel, tarjetas sin sombras pesadas, tipografía Inter y estados explícitos. No hay datos simulados de tickets/sprints presentados como funcionales.
