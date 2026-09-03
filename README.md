# uniTask

Gestor Scrum universitario tipo Jira — Angular + Tailwind, AdonisJS, Lucid ORM y MySQL.

**Estado: planificación. No contiene código de aplicación ni funcionalidades implementadas.**

## Equipo

| Integrante | GitHub | Responsabilidad principal |
|---|---|---|
| 1 — Gener | @GenerSuhul | Base, auth, usuarios, roles, shell e integración |
| 2 — Gadiel | @GadielMilian02 | Tickets, asignación, comentarios, historial y correo |
| 3 — Erik | @EgarciaR04 | Backlog, sprints, tablero, dashboard y Azure |

Cada uno desarrolla frontend + backend y pruebas de su módulo. El DOCX/documento académico queda para el final. Aceptar la invitación privada para acceder y ser asignable.

## Empezar

1. Aceptar invitación al repositorio.
2. Leer [arquitectura](docs/architecture/README.md) y [flujo Git](CONTRIBUTING.md).
3. Abrir [Issues](https://github.com/GenerSuhul/uniTask/issues), filtrar integrante-1/2/3.
4. Empezar por UT-01 (Gener), UT-02 (Gadiel), UT-03 (Erik). Respetar dependencias.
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

apps/backend y apps/frontend son reservas; generadores y dependencias se harán en UT-01/UT-04. No ejecutar npm install aún: no hay package.json. Sin Azure ni CI de aplicación desplegados. Nunca subir secretos; .env.example muestra configuración conceptual.
