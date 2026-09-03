# Pantallas del ejercicio práctico

Aplicar [guía UI](README.md); no copiar el sitio promocional de Notion. El sistema es gestor Scrum uniTask, no editor de documentos genérico. Esta es especificación de desarrollo, sin pantallas implementadas.

## Estructura de navegación

Shell de 64px superior: marca uniTask, contexto del sprint cuando exista, usuario/perfil y salir. Navegación lateral de trabajo: Resumen, Tickets, Backlog, Sprints, Usuarios (solo permiso autorizado). En móvil se vuelve menú desplegable/drawer. Cuerpo sobre papel con tarjetas blancas; una acción primaria por vista.

## Dueños y comportamiento

| Pantalla | Dueño / tareas | Contenido y acción | Resultado verificable |
|---|---|---|---|
| Acceso | Gener UT-05 | Correo, contraseña, Entrar y Recuperar | Login real, error genérico y sesión válida |
| Recuperación/reset | Gener UT-06 | Correo/enlace y nueva contraseña | Token vencido/usado visible, correo enviado sin enumerar usuarios |
| Perfil/cambio de clave | Gener UT-06/07 | Datos personales y cambio protegido | Cambios persisten; sin exponer hash ni secretos |
| Usuarios/roles | Gener UT-07/08 | Lista, formulario y rol PO/SM/Desarrollador | Permisos en servidor, no solo ocultar botón |
| Tickets | Gadiel UT-11/12 | Tabla/tarjetas, filtros, Crear ticket y modal rápido | Categoría/prioridad válidas y CRUD real |
| Detalle ticket | Gadiel UT-13/14/15 | ID/título/descripción, responsable, estado, comentarios, historial | Autor/fecha/anterior/nuevo/comentario del backend; correo de evento acordado |
| Backlog | Erik UT-19 | Pendientes/devueltos, origen de sprint, asignación | Ticket pasa a sprint conservando participación anterior |
| Sprints/planificación | Erik UT-18/19 | Lista, crear/editar, PO/SM/devs, selección de tickets | Asignaciones válidas y participantes visibles |
| Tablero | Erik UT-20/21 con Gadiel UT-16 | Por hacer, En proceso, Rechazado, Finalizado | Estado por API; alternativa al drag; permisos y errores claros |
| Cierre de sprint | Erik UT-20/22 | Resumen terminados/pendientes y confirmación explícita | Fecha automática y retorno pendientes en transacción |
| Dashboard | Erik UT-21 | Conteos reales y enlaces a tickets/sprints | Sin cifras inventadas; estados vacíos/carga/error |
| Errores compartidos | Gener UT-08 con ambos | 403/404/expirada, navegación de salida segura | Rutas y servidor protegidos |

Todas las fechas se guardan en UTC; mostrar zona horaria de forma coherente y documentada. Las fechas de inicio/fin de sprint no se editan como sustituto de las transiciones del servidor.

## Estructura del detalle

1. Identificador y título, prioridad/categoría con texto.
2. Descripción y responsable, acciones autorizadas.
3. Estado y selector/transición permitida.
4. Comentarios.
5. Timeline de historial de estados y participaciones de sprints.

La UI debe explicar por qué un ticket volvió al backlog; no borrar la referencia al sprint anterior. No confundir badge Rechazado con eliminación física.

## Demostración conjunta

Gener entra y muestra sesión/rol -> Gadiel crea, asigna y cambia ticket con comentario -> Erik lo planifica en sprint A y lo cierra pendiente -> vuelve al backlog -> participa en B -> Gadiel muestra historial intacto. Mostrar una validación y un acceso denegado. Todos consumen Angular/API/MySQL reales.
