# Matriz docente — temas, práctica y evidencias

Fuente: requisitos pegados por el usuario en esta conversación, 2026-09-03. Se complementan con el plan Scrum de Notion. No constituyen una orden de desplegar, instalar ni producir documentos finales ahora. Estado general: pendiente de implementación y exposición.

La guía del ingeniero requiere un ejercicio integrado, no una demostración aislada por tecnología. Cada responsable implementa UI y backend de su dominio y explica sus evidencias. [Mapa UI](../ui/screens.md).

## 1. AdonisJS — Gener / integrante 1

| Temas requeridos | Demostración en uniTask | Tareas |
|---|---|---|
| Introducción, características principales | Explicar qué resuelve el framework en el monolito modular | UT-01, UT-09 |
| Instalación y configuración | Arranque reproducible con versiones y variables; sin revelar secretos | UT-01 |
| Estructura y convenciones del proyecto | Recorrer app, config, start, database y tests | UT-01, UT-10 |
| Creación/organización de rutas | Seguir endpoint auth desde ruta a controlador | UT-03, UT-05 |
| Controladores | Recibir request, delegar y responder HTTP | UT-05, UT-07 |
| Servicios | Mostrar regla de negocio separada de HTTP | UT-05, UT-06 |
| Middleware | Auth y manejo transversal; orden razonado | UT-08 |
| Solicitudes/respuestas | Payload login válido/inválido y respuesta JSON | UT-05, UT-09 |
| Validación de datos | Rechazar correo/campos inválidos desde backend y mostrar en Angular | UT-05, UT-07 |
| Manejo de errores | Respuesta consistente sin stack sensible | UT-01, UT-09 |
| Variables de entorno | .env local, .env.example y validación de configuración | UT-01, UT-23 |
| Autenticación y protección de rutas | Login/logout, 401/403 y prueba por rol/recurso | UT-05, UT-08 |
| Organización modular | Límites auth/users, tickets y sprints con servicios compartidos | UT-01, UT-10 |

## 2. Lucid ORM — Gadiel / integrante 2

| Temas requeridos | Demostración | Tareas |
|---|---|---|
| Introducción | Relación entre modelo y persistencia sin SQL pegado en controladores | UT-02, UT-17 |
| Conexión a base de datos | Configuración MySQL por entorno coordinada con Gener | UT-01, UT-02 |
| Creación de modelos | Ticket/Comment con tipos y relaciones | UT-11, UT-14 |
| Crear/ejecutar migraciones | Construir esquema en BD vacía, revisar orden de FK | UT-02, UT-17 |
| Seeders/datos iniciales | Roles/usuarios demo y datos reproducibles de prueba | UT-07, UT-17 |
| CRUD | Alta/lista/actualización/borrado permitido desde ORM | UT-11, UT-17 |
| Relaciones entre modelos | Usuario-ticket, ticket-comentario/historial y ticket-sprint | UT-02, UT-14, UT-19 |
| Consultas ORM | Filtros/paginación y carga de relaciones sin duplicar reglas | UT-11, UT-16 |
| Validaciones y errores de persistencia | FK/unicidad, rollback y traducción a respuesta comprensible | UT-13, UT-17 |

## 3. MySQL — Gadiel / integrante 2

| Temas requeridos | Demostración | Tareas |
|---|---|---|
| Introducción y características | Por qué relacional y papel de integridad/transacciones | UT-02, UT-17 |
| Creación de bases/tablas | Crear BD de desarrollo y ejecutar tablas mediante migraciones Lucid | UT-01, UT-02, UT-17 |
| Tipos de datos | Justificar ID, texto, fechas UTC y estados según versión elegida | UT-02 |
| Llaves primarias/foráneas | Identidad de ticket y relación con usuario/sprint | UT-02, UT-17 |
| Relaciones entre tablas | Diagrama y consultas del dominio Scrum | UT-02, UT-19 |
| Restricciones | NOT NULL, unicidad, FK y reglas según motor/versiones | UT-02, UT-17 |
| Crear registros | Ticket de demostración desde Angular/API/Lucid | UT-11 |
| Consultar registros | Lista filtrada y SELECT de verificación | UT-11, UT-17 |
| Actualizar registros | Editar ticket y observar persistencia | UT-11, UT-13 |
| Eliminar registros | DELETE contractual y política explícita de conservación del historial | UT-03, UT-11, UT-17 |
| Consultas básicas SQL | SELECT con WHERE/JOIN/ORDER BY; explicar INSERT/UPDATE/DELETE equivalentes | UT-17 |
| Integración AdonisJS/Lucid/MySQL | Seguir request hasta fila persistida y respuesta | UT-17 |

Regla de compatibilidad: explicar SQL no significa mantener un esquema manual paralelo. Migraciones son la fuente versionada de tablas; seeders la de datos iniciales. Para demostrar DML SQL directo, usar registros descartables en una base de prueba con transacción/rollback; nunca borrar historial de la demo ni modificar producción. No se ejecuta SQL en esta fase de planificación.

## 4. APIs REST — Erik / integrante 3, con ejemplos de todos

| Temas requeridos | Demostración | Tareas |
|---|---|---|
| Concepto API y arquitectura REST | Cliente separado, recursos, contratos y representación | UT-03, UT-22 |
| Creación de endpoints | Recursos users/tickets/sprints y rutas coherentes | UT-03, UT-18 |
| GET | Consultar tickets/backlog/sprints | UT-11, UT-19 |
| POST | Crear ticket/sprint | UT-11, UT-18 |
| PUT | Actualizar recurso según contrato aprobado | UT-03, UT-11, UT-18 |
| DELETE | Borrar/desactivar según política documentada y trazabilidad | UT-03, UT-11, UT-18 |
| Códigos HTTP | Mostrar éxito y 401/403/404/validación/conflicto según contrato | UT-03, UT-08, UT-22 |
| JSON | Request/response reales y formato de errores | UT-03 |
| Validación recibida y errores | Payload inválido y error visible en Angular | UT-16, UT-22 |
| Postman o Insomnia | Colección exportable sanitizada; auth y casos negativos | UT-09, UT-17, UT-22 |
| Consumo desde Angular | Demostración de flujo completo, no solo Postman | UT-16, UT-21, UT-24 |

PUT y DELETE deben aparecer explícitamente en el contrato y la demo; PATCH puede complementar pero no reemplazar los verbos pedidos. No inventar un endpoint destructivo solo para marcar una casilla: decidir antes política de borrado y ejemplos seguros.

## 5. Azure — Erik / integrante 3

| Temas requeridos | Demostración/evidencia prevista | Tareas |
|---|---|---|
| Introducción y nube | Servicios administrados, cliente/servidor, costos y responsabilidades | UT-23 |
| Azure App Service | Plan de publicación backend y verificación de salud | UT-23, UT-24 |
| Azure Database for MySQL | Conexión, acceso restringido, TLS y administración | UT-23, UT-24 |
| Azure Static Web Apps | Publicación Angular y URL de API pública | UT-23, UT-24 |
| Azure Pipelines | Explicar pipeline fuente -> validación/pruebas -> build -> despliegue; especificar secretos y aprobaciones | UT-23 |
| Despliegue básico backend | URL y endpoints verificables después de aprobación | UT-24 |
| Publicación frontend | UI accesible consumiendo API publicada | UT-24 |
| Variables de entorno | Separar config pública frontend y secretos backend | UT-23, UT-24 |
| Seguridad y conexión BD | HTTPS/CORS, no credenciales en navegador/Git, acceso mínimo y backup/rollback | UT-23, UT-24 |

Azure Pipelines NO equivale a GitHub Actions: investigar y explicar el servicio solicitado, aunque el mecanismo de despliegue final se acuerde después. El docente pide investigar conceptos/servicios y explicar despliegue; el plan Notion además plantea demo publicada. Registrar diferencia, no afirmar despliegue realizado. Costos/recursos requieren aprobación previa.

## 6. Git — Gener / integrante 1

| Temas requeridos | Demostración | Tareas |
|---|---|---|
| Conceptos básicos | Working tree, staging, commit, remoto y PR | Base + UT-10 |
| Creación/configuración repo | uniTask, acceso equipo e identidad Git | Base + UT-10 |
| Commits | Revisar diff, commit pequeño y trazable a Issue | Todas + UT-10 |
| Ramas | main/develop y ramas por tarea con revisión | Todas + UT-10 |
| Publicación GitHub/GitLab/Bitbucket | Se eligió GitHub; push y recorrido del repo | Base + UT-10 |
| .gitignore | Mostrar exclusión de entorno, dependencias y compilados | Base + UT-01 |
| README de ejecución | Pasos reproducibles al existir la app; hoy declara planificación | UT-10 |

## Ejercicio integrado — criterios de aceptación

- [ ] Angular/Tailwind muestran la [UI uniTask](../ui/README.md), no mocks aislados.
- [ ] AdonisJS expone API REST validada con manejo de requests/responses/errores.
- [ ] Lucid gestiona modelos, migraciones, seeders, relaciones y CRUD sobre MySQL.
- [ ] GET/POST/PUT/DELETE demostrados de forma segura y conforme al contrato.
- [ ] Angular consume la API y refleja persistencia real, roles e historial.
- [ ] Código fuente completo publicado en GitHub; README reproducible.
- [ ] Cada integrante explica su frontend, backend, pruebas y tema asignado.

## Entregables finales — registrados, diferidos

1. Presentación PowerPoint o Genially.
2. Ejercicio práctico desarrollado/presentado en clase.
3. Enlace al repositorio con código fuente completo (hoy aún solo planificación).
4. Investigación PDF APA 7; DOCX puede ser fuente de edición al final, no sustituye el PDF solicitado.

Estructura mínima del documento: carátula, introducción, objetivo general, objetivos específicos, desarrollo del contenido, descripción del ejercicio práctico, conclusiones, recomendaciones, bibliografía y cuestionario de 15 preguntas. Fuentes citadas y registradas en APA 7, redacción clara/ordenada. Mantener reparto Notion: Gener AdonisJS/Git y preguntas 1–5; Gadiel Lucid/MySQL y 6–10; Erik REST/Azure y 11–15. Los tres participan, dominan sus temas y responden preguntas del docente/compañeros.

No se generó presentación, PDF ni DOCX aquí. Conservar notas/fuentes/evidencias durante el desarrollo evita reconstruir la investigación al final.
