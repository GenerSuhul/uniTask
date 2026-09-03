# Contrato REST — propuesta para UT-03

Auth, perfil, usuarios y roles I1 ya están implementados. El contrato exacto, sesión/CSRF y respuestas se documentan en [verificación local I1](../qa/local-i1.md). Las rutas de I2/I3 de esta tabla siguen siendo propuestas pendientes de implementación y acuerdo con el equipo.

| Módulo | Rutas propuestas bajo /api/v1 | Dueño |
|---|---|---|
| Auth | /auth/login, /auth/logout, /auth/forgot-password, /auth/reset-password, /auth/change-password, /auth/me | I1 |
| Usuarios | /users, /users/:id, /roles | I1 |
| Tickets | /tickets, /tickets/:id, /tickets/:id/assignee, /tickets/:id/status | I2 |
| Comentarios/historial | /tickets/:id/comments, /tickets/:id/history | I2 |
| Backlog | /backlog | I3 |
| Sprints | /sprints, /sprints/:id, /sprints/:id/members, /sprints/:id/tickets, /sprints/:id/status | I3 |
| Resumen | /dashboard | I3 |

Acordar verbos, payloads, validación, sesión, paginación, JSON de errores y códigos HTTP. Cada módulo entregará colección Postman/Insomnia sanitizada y pruebas positivas/negativas. Autorizar en servidor por rol/recurso; no confiar en rol ni IDs del cliente.
