# Plan del equipo

24 tareas: 8 por integrante. Cuatro hitos: Fundación, Módulos, Integración, Entrega. Estimaciones orientativas, sin fechas prometidas. Todas pendientes; este repositorio no implementa la aplicación.

Ampliación 2026-09-03: mantener las 24 tareas y el reparto; sus criterios incorporan [guía UI UMG](../ui/README.md) y [matriz docente completa](teacher-requirements.md). No duplicar Issues para esta ampliación. Antes de programar, integrar el PR de documentación en develop y actualizar la rama personal desde develop.

| Tarea | Responsable | Issue | Dependencias |
|---|---|---|---|
| UT-01 Preparar AdonisJS y configuración base | @GenerSuhul | [#1](https://github.com/GenerSuhul/uniTask/issues/1) | Ninguna |
| UT-02 Acordar modelo de datos y orden de migraciones | @GadielMilian02 | [#2](https://github.com/GenerSuhul/uniTask/issues/2) | Ninguna |
| UT-03 Definir contrato REST y matriz de permisos | @EgarciaR04 | [#3](https://github.com/GenerSuhul/uniTask/issues/3) | Ninguna |
| UT-04 Preparar Angular, Tailwind y shell compartido | @GenerSuhul | [#4](https://github.com/GenerSuhul/uniTask/issues/4) | UT-01, UT-03 |
| UT-05 Implementar login, logout y sesión E2E | @GenerSuhul | [#5](https://github.com/GenerSuhul/uniTask/issues/5) | UT-01, UT-02, UT-03, UT-04 |
| UT-06 Implementar recuperación y cambio de contraseña por correo | @GenerSuhul | [#6](https://github.com/GenerSuhul/uniTask/issues/6) | UT-05 |
| UT-07 Implementar usuarios, roles y perfil | @GenerSuhul | [#7](https://github.com/GenerSuhul/uniTask/issues/7) | UT-05 |
| UT-08 Integrar autorización por recurso y rutas protegidas | @GenerSuhul | [#8](https://github.com/GenerSuhul/uniTask/issues/8) | UT-07, UT-11, UT-18 |
| UT-09 Validar seguridad y autenticación del equipo | @GenerSuhul | [#9](https://github.com/GenerSuhul/uniTask/issues/9) | UT-06, UT-08 |
| UT-10 Integrar entrega estable y guía de arranque | @GenerSuhul | [#10](https://github.com/GenerSuhul/uniTask/issues/10) | UT-09, UT-17, UT-24 |
| UT-11 Implementar CRUD y formulario de tickets | @GadielMilian02 | [#11](https://github.com/GenerSuhul/uniTask/issues/11) | UT-02, UT-03, UT-04, UT-05 |
| UT-12 Implementar asignación de tickets y modal rápido | @GadielMilian02 | [#12](https://github.com/GenerSuhul/uniTask/issues/12) | UT-07, UT-11 |
| UT-13 Implementar estados e historial inmutable | @GadielMilian02 | [#13](https://github.com/GenerSuhul/uniTask/issues/13) | UT-11, UT-03 |
| UT-14 Implementar comentarios y detalle completo | @GadielMilian02 | [#14](https://github.com/GenerSuhul/uniTask/issues/14) | UT-11, UT-13 |
| UT-15 Enviar notificaciones de asignación y cambios | @GadielMilian02 | [#15](https://github.com/GenerSuhul/uniTask/issues/15) | UT-06, UT-12, UT-13, UT-03 |
| UT-16 Integrar tickets con backlog y tablero | @GadielMilian02 | [#16](https://github.com/GenerSuhul/uniTask/issues/16) | UT-12, UT-13, UT-19, UT-21 |
| UT-17 Probar tickets e integridad Lucid/MySQL | @GadielMilian02 | [#17](https://github.com/GenerSuhul/uniTask/issues/17) | UT-14, UT-15, UT-16 |
| UT-18 Implementar sprints, participantes y planificación | @EgarciaR04 | [#18](https://github.com/GenerSuhul/uniTask/issues/18) | UT-02, UT-03, UT-04, UT-05, UT-07 |
| UT-19 Implementar backlog y relación ticket-sprint | @EgarciaR04 | [#19](https://github.com/GenerSuhul/uniTask/issues/19) | UT-11, UT-18 |
| UT-20 Implementar ciclo de sprint y retorno al backlog | @EgarciaR04 | [#20](https://github.com/GenerSuhul/uniTask/issues/20) | UT-18, UT-19, UT-13 |
| UT-21 Construir tablero de sprint y dashboard | @EgarciaR04 | [#21](https://github.com/GenerSuhul/uniTask/issues/21) | UT-19, UT-20, UT-13 |
| UT-22 Probar trazabilidad y retorno entre sprints | @EgarciaR04 | [#22](https://github.com/GenerSuhul/uniTask/issues/22) | UT-20, UT-21, UT-16 |
| UT-23 Preparar plan Azure y despliegue | @EgarciaR04 | [#23](https://github.com/GenerSuhul/uniTask/issues/23) | UT-01, UT-04, UT-03 |
| UT-24 Desplegar y verificar demo en Azure | @EgarciaR04 | [#24](https://github.com/GenerSuhul/uniTask/issues/24) | UT-09, UT-17, UT-22, UT-23 |

Los 24 Issues tienen criterios de aceptación. La etiqueta pendiente-invitacion indica responsable previsto, aún no asignable. Al aceptar: abrir Issue -> Assignees -> usuario indicado y retirar etiqueta. No confundir mención con asignación efectiva.
