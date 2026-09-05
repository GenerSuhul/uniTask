# Arquitectura

Estado: base I1 ejecutable localmente. Ver README raíz y docs/qa/local-i1.md. I2/I3 pendientes de integrar.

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

La base usa Angular 22 / Tailwind 4 y AdonisJS 7 / Lucid 22 con Node 24. El frontend separa `core` (cliente/guardas), `shared` (shell) y `features` (auth, home, users, profile). Los módulos de compañeros se agregan bajo `features`, sin duplicar shell ni cliente HTTP.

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

1. I1 resuelto: sesión web con cookie HttpOnly, MySQL como store, 2h inactividad, CSRF Shield + Angular XSRF. Nunca token en localStorage. Proxy `/api` mantiene mismo origen en desarrollo. Azure deberá conservar mismo sitio o revisar arquitectura de cookies antes de desplegar.
2. I1 resuelto: un rol global PO/SM/Developer. PO administra cuentas; cualquier cuenta activa edita su propio perfil. Los permisos por ticket/sprint siguen a cargo de I2/I3. No basta la guarda de Angular: el servidor aplica middleware de auth y rol.
3. Campos obligatorios, transiciones y borrado compatible con trazabilidad.
4. Eventos/destinatarios de correo y reintentos.
5. Un solo sprint activo por ticket, concurrencia y reapertura: validar con equipo.
6. Multi-proyecto no está especificado: no agregarlo como requisito obligatorio.
7. Costos Azure requieren aprobación antes de provisionar.
