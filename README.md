# uniTask

Gestor Scrum universitario tipo Jira — Angular + Tailwind, AdonisJS, Lucid ORM y MySQL.

**Estado: implementación local integrada de I1 + tickets I2.** Ejecuta acceso, perfil, usuarios, equipo Scrum, tickets, historial, correo local y notificaciones internas. Sprints/backlog/tablero I3 y Azure siguen pendientes. No es todavía la entrega final del equipo.

## Ejecutar en local

Requiere Node 24.15+ (se usó 24.20), npm 11 y Docker Desktop con contenedores Linux. No instalar MySQL en Windows.

```sh
npm run setup
npm --prefix apps/backend ci
npm --prefix apps/frontend ci
npm run db:up
cd apps/backend
node ace migration:run
node ace db:seed
cd ../..
npm run dev:backend
# En otra terminal, desde la raíz:
npm run dev:frontend
```

- Aplicación: http://localhost:5174
- Backend: http://127.0.0.1:3333/api/health
- Correo de pruebas: http://localhost:8025 (Mailpit; no envía correos al exterior).
- La campana dentro de uniTask conserva asignaciones y cambios aunque falle el envío SMTP.
- Credenciales iniciales: `.local/ACCESO-LOCAL.txt`, generado localmente e ignorado por Git.
- Cuentas que crea el seed de desarrollo, todas con la contraseña de `DEMO_PASSWORD`:

  | Correo | Nombre | Rol |
  |---|---|---|
  | `gener@unitask.local` | Gener Suhul | Product Owner |
  | `egarciar56@miumg.edu.gt` | Eric Garcia | Scrum Master |
  | `egadiel@unitask.local` | Eliezer Gadiel | Developer |

  Las tres quedan dentro del equipo Scrum, requisito para aparecer en los selectores de asignación. `node ace db:seed` se puede repetir sin duplicar cuentas, y el seed de personas no se ejecuta en el entorno de pruebas.
- MySQL: `127.0.0.1:3308`, base `unitask`, volumen independiente `unitask_mysql_data`.
- Detener contenedores conservando datos: `npm run db:stop`. No usar `down -v` salvo querer borrar la BD.
- En esta laptop existe Node portable en `%LOCALAPPDATA%/uniTask/tools/node-v24.20.0-win-x64`; solo se añadió al PATH de los procesos del proyecto, no al PATH global.
- [Guía operativa y resultados de pruebas](docs/qa/local-i1.md).

## Equipo

| Integrante | GitHub | Responsabilidad principal |
|---|---|---|
| 1 — Gener | @GenerSuhul | Base, auth, usuarios, roles, shell e integración |
| 2 — Gadiel | @EliezerG02 | Tickets, asignación, comentarios, historial y correo |
| 3 — Erik | @EgarciaR04 | Backlog, sprints, tablero, dashboard y Azure |

Cada uno desarrolla frontend + backend y pruebas de su módulo. El DOCX/documento académico queda para el final. Aceptar la invitación privada para acceder y ser asignable.

## Empezar

1. Aceptar invitación al repositorio.
2. Leer [arquitectura](docs/architecture/README.md) y [flujo Git](CONTRIBUTING.md).
3. Abrir [Issues](https://github.com/GenerSuhul/uniTask/issues), filtrar integrante-1/2/3.
4. Consultar el estado y las dependencias actuales en `docs/planning/README.md`.
5. Rama personal o nueva por tarea; PR revisado hacia develop.

## Navegación

- [Guía UI compartida — estilo papel y paleta UMG](docs/ui/README.md)
- [Pantallas por integrante](docs/ui/screens.md)
- [Matriz completa de temas del ingeniero](docs/planning/teacher-requirements.md)
- [Plan y tareas](docs/planning/README.md)
- [Requisitos](docs/planning/requirements.md)
- [Arquitectura](docs/architecture/README.md)
- [Propuesta REST](docs/api/README.md)
- [Pruebas](docs/qa/README.md)
- [Azure diferido](infra/azure/README.md)
- [Fuente Notion](https://app.notion.com/p/3d05d053536f8110b80feed8a1751758)

## Ramas

main: estable. develop: integración. Iniciales: codex/i1-fundacion-auth, codex/i2-tickets y codex/i3-backlog-sprints. El prefijo de trabajo codex/ conserva el flujo de funcionalidades y PRs del plan fuente.

## Alcance reservado

I1 y el módulo de tickets I2 son ejecutables; backlog/sprints/tablero I3 continúan reservados. No hay Azure desplegado ni CI/CD confirmado. Nunca subir `.env`, credenciales, logs o estados autenticados del navegador. La documentación académica/PDF/presentación queda para el final.
