# Colaboración

Aceptar invitación, clonar, elegir Issue propia y leer dependencias.

    git clone https://github.com/GenerSuhul/uniTask.git
    cd uniTask
    git switch develop
    git pull --ff-only origin develop

## Ramas

- main: entrega estable, sin trabajo directo.
- develop: integración mediante PR.
- codex/i1-fundacion-auth, codex/i2-tickets, codex/i3-backlog-sprints: ramas iniciales personales.
- Siguientes tareas: una rama corta desde develop, codex/ut-XX-descripcion.

    git switch develop
    git pull --ff-only origin develop
    git switch -c codex/ut-XX-descripcion
    # Realizar la tarea; revisar qué se agrega.
    git status
    git add <archivos-de-la-tarea>
    git diff --cached
    git commit -m "feat(tickets): describir cambio"
    git push -u origin codex/ut-XX-descripcion

Abrir PR con base develop, Issue y evidencia. I1 revisa I2, I2 revisa I3, I3 revisa I1. No autoaprobar; resolver conflictos en rama de trabajo; nunca force-push en ramas compartidas.

Usar Refs #N en PRs hacia develop y cerrar la Issue tras aceptar la entrega. No asumir cierre automático: develop no es rama predeterminada. Promoción develop -> main por PR aparte.

No subir .env, tokens, contraseñas, dumps, node_modules ni datos personales. Sí .env.example sanitizado y lockfiles cuando existan.

## Terminado técnico

- Cumplir [guía UI](docs/ui/README.md), [checklist visual](docs/ui/review-checklist.md) y [temario docente](docs/planning/teacher-requirements.md) aplicables al módulo.
- Criterios de la Issue demostrados.
- Angular consume backend real; no solo mocks.
- Validación y permisos positivos/negativos probados.
- Migraciones/seeders reproducibles.
- Evidencia sanitizada y nota técnica del módulo.
- PR revisado e integrado.

DOCX/investigación académica final y presentación están diferidos. Estas reglas son acuerdos de equipo: no afirmar protección técnica sin confirmación de GitHub.
