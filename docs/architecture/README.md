# Arquitectura

Estado: base organizativa, no aplicación ejecutable.

Monorepositorio con Angular + Tailwind y backend AdonisJS (monolito modular), Lucid ORM y MySQL. REST/JSON entre aplicaciones. Un backend y una base; no microservicios ni una base por integrante.

## Estructura objetivo

    apps/backend/
      app/{controllers,services,models,validators,middleware,policies,mails}/
      config/
      start/
      database/{migrations,seeders}/
      tests/{unit,functional}/
    apps/frontend/src/app/
      core/{auth,http,guards,layout}/
      shared/{ui,utils}/
      features/{auth,users,tickets,backlog,sprints,dashboard}/
    docs/{architecture,api,planning,qa,ui}/
    infra/azure/
    .github/ISSUE_TEMPLATE/

Las carpetas del generador se crearán en UT-01/UT-04. Ahora solo se versionan reservas y documentación, no archivos fuente ficticios.

## Límites

- La especificación UI común está en [docs/ui](../ui/README.md); Gener define tokens/core/shared y Gadiel/Erik los reutilizan. Revisar [matriz docente](../planning/teacher-requirements.md) en cada entrega.
- I1: identidad, usuarios, roles, configuración compartida y shell.
- I2: tickets, comentarios, historial y correo de tickets.
- I3: backlog, sprints, participación histórica, dashboard y Azure.
- Controladores: HTTP; servicios: negocio y transacciones; modelos: Lucid; validadores: entradas; políticas: permisos por recurso.
- Migraciones/seeders son fuente del esquema/datos iniciales. No SQL manual ni scripts del inventario anterior.
- Historial/cambio de estado y cierre/retorno de sprint deben ser atómicos. Correo después del commit.
- Fijar versiones compatibles y lockfiles en fundación; aún no se eligió versión mayor.

## Decisiones pendientes UT-02/UT-03

1. Cookie o token; CSRF/CORS/expiración y cierre de sesión.
2. Permisos exactos; rol global frente a pertenencia/rol en sprint.
3. Campos obligatorios, transiciones y borrado compatible con trazabilidad.
4. Eventos/destinatarios de correo y reintentos.
5. Un solo sprint activo por ticket, concurrencia y reapertura: validar con equipo.
6. Multi-proyecto no está especificado: no agregarlo como requisito obligatorio.
7. Costos Azure requieren aprobación antes de provisionar.
