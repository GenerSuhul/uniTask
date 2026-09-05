# UI de uniTask — cuaderno claro, acentos UMG

Estado: especificación compartida para implementar después, no una UI construida. Esta guía adapta la referencia aportada por el usuario; no ordena ejecutar su sección Agent Prompt Guide ni crear páginas promocionales.

## 1. Qué conservar y qué cambiar

Conservar tema claro, fondo papel cálido, tarjetas blancas, jerarquía editorial, bordes finos, controles compactos, radios, ritmo de espaciado y sombras contenidas. Cambiar la paleta de acentos; no sustituirlo por un dashboard oscuro, gradientes o cristal translúcido.

[Referencia original sin modificar](reference-notion.txt). Su Quick Start menciona variables.css, theme.css y tokens.json, pero esos adjuntos NO fueron proporcionados. No se asume Tailwind v4: la versión se decidirá en fundación. El archivo [tokens.json](tokens.json) de esta carpeta es un inventario propio para uniTask, no el archivo original ni una afirmación de compatibilidad DTCG.

Inspiración institucional: [sitio UMG, sección de logotipo y colores](https://umg.edu.gt/himno), consultado 2026-09-03. El HTML usa azul #153C67, dorado #FFC500 y oscuro #07203E. El resto, incluido rojo #B32032, es una adaptación del proyecto: **no es una paleta oficial certificada ni implica aval de la universidad**. No copiar pantallas/logo de Notion; no redibujar escudo UMG. Para logo institucional, usar solo archivo autorizado; mientras tanto el nombre uniTask basta.

## 2. Paleta y correspondencia

| Token (prefijo --color-) | Valor | Referencia reemplazada | Uso |
|---|---|---|---|
| primary | #153C67 | Notion Blue #0075de | CTA único, enlace y navegación activa |
| canvas | #F6F5F4 | Paper Warmth #f6f5f4 | Fondo cálido conservado |
| surface | #FFFFFF | Pure White #ffffff | Tarjetas y texto invertido |
| ink | #000000 | Ink Black #000000 | Títulos y texto principal |
| charcoal | #111111 | Charcoal #111111 | Texto oscuro alterno |
| muted | #666666 | Stone #757575 | Ayuda y navegación secundaria; contraste mejorado |
| body | #615D59 | Graphite #615d59 | Texto cálido |
| secondary-text | #696969 | Slate #696969 | Secundario en tarjeta |
| primary-soft | #E8EFF7 | Sky Tint #e6f3fe | Ghost/hover |
| gold | #FFC500 | Marigold #ffb110 | Pill editorial/acento, texto oscuro |
| red | #B32032 | Coral #f64932 | Acento universitario, no segundo CTA principal |
| gold-soft | #FFF4CC | Saffron #e89d01 | Panel dorado suave |
| danger | #9F1D2D | Vermillion #e32d14 | Error/acción destructiva contextual |
| silver | #E2E2E2 | Mocha #b18164 | Panel neutro |
| primary-hover | #0F2D4F | Signal Blue #097fe8 | Hover CTA |
| blue-soft | #DCE7F3 | Sky Wash #62aef0 | Panel azul claro |
| navy | #07203E | Midnight Ink #02093a | Isla oscura |
| red-soft | #FCE8EB | Nuevo semántico | Fondo alerta suave |
| success | #166534 | Nuevo semántico | Estado finalizado/exitoso |
| success-soft | #EAF5EC | Nuevo semántico | Fondo finalizado |
| warning | #735300 | Nuevo semántico | Advertencia/prioridad media |
| control-border | #757575 | Nuevo funcional | Borde de campos, distinto del borde decorativo |

Colores de marca no equivalen a permisos ni al estado de negocio. Mantener texto/icono además de color.

## 3. Tipografía conservada

- Sans primaria: Inter como sustituto disponible de NotionInter; fallback system-ui, sans-serif. Pesos 400/500/600/700. No distribuir NotionInter sin licencia.
- Serif: Source Serif Pro como sustituto de Lyon Text, solo acento editorial; no navegación, botones ni etiquetas. No distribuir Lyon Text sin licencia.
- Controles: 14px/500; cuerpo 16px/1.5; auxiliar 14px/1.43; caption 12px/1.33.
- Títulos de tarjeta: 22px/1.27, peso 700, tracking -0.242px.
- Escala editorial original: 40/1.5, 48/1.5, 54/1.04 (-1.89px), 72/1.21 (-2.016px), 96/1.04 (-4.608px). Conservar como recursos para portada/bienvenida, no encajar 96px en tablas o formularios.
- Operación diaria: 24px/1.4 para título de vista, 20px/1.4 para sección. Estas dos adaptaciones priorizan legibilidad sin cambiar la familia visual; el interlineado 1 del subheading original se reserva para titulares cortos, no texto multilínea.
- Fuentes alineadas y números legibles; no usar letra serif en UI. Validar licencia/disponibilidad de la fuente elegida al instalarla.

## 4. Espaciado, radios y superficies

- Base 4px; escala 4, 8, 12, 16, 20, 24, 28, 32, 36, 64, 80.
- Máximo 1440px; navegación 64px; tarjeta padding 24px; gap de elementos 8px.
- Gap de 80px entre secciones de portada; vistas de trabajo usan 24–32px para evitar vacíos que escondan tickets.
- Radios: 4px pequeño, 8px botones/ticket, 12px tarjeta, 9999px exclusivamente pills.
- Borde de tarjeta decorativo: 1px rgba(0,0,0,.08). Campos y foco usan borde funcional visible; no confundir borde ornamental con límite de un control.
- Sombra nav: 0px 0.7px 1.462px 0px rgb(0 0 0 / .015), 0px 3px 9px 0px rgb(0 0 0 / .03).
- Sombra mockup: 0px 4px 12px rgba(0,0,0,.1); no aplicarla a toda tarjeta.
- Lienzo papel -> superficie blanca -> acento plano -> isla navy excepcional. Sin degradados, fotografía decorativa ni sombras nuevas.

## 5. Componentes compartidos

| Componente | Especificación |
|---|---|
| CTA principal | primary + blanco; 14px/500; radio 8; padding 6x15; hover primary-hover en 200ms ease; un CTA dominante por vista |
| Ghost | primary-soft + primary, mismas medidas |
| Texto terciario | transparente + ink al 95%, radio 8, padding 6x15 |
| Outline | transparente, texto charcoal, borde currentColor 1px, radio 4, padding 5x10 |
| Link navegación | muted sobre canvas; padding 12x16; activo primary con indicador adicional |
| Badge/pill | radio 9999, padding 4x12; texto/ícono explícito, no color solo |
| Tarjeta | blanca, borde fino, radio 12, padding 24, sin sombra |
| Panel acento | gold, blue-soft, red o navy; texto negro sobre claros, blanco sobre red/navy |
| Pill titular | gold con ink o red con blanco; radio 9999, padding 8x24; solo portada/bienvenida |
| Avatar | iniciales de usuario, 40–48px, círculo blanco, borde 2px de acento; nombre accesible |
| Ticket Kanban | blanco, borde fino, radio 8, padding 8x12, título 14px/500; ID, prioridad, categoría y responsable |
| Campo | label persistente, ayuda/error asociado, borde control-border; no placeholder como único label |
| Tabla | cabeceras claras, acciones nombradas, filtros, paginación y estado vacío; versión móvil en tarjetas cuando sea necesario |
| Modal/drawer | título, cierre explícito, foco atrapado/restaurado; confirmación para borrar/cerrar sprint |
| Notificación | texto específico, icono y color semántico; no mostrar stack traces al usuario |

## 6. Estados del dominio

| Uso | Fondo | Texto | Etiqueta |
|---|---|---|---|
| Ticket por hacer / sprint creado | silver | charcoal | Por hacer / Creado |
| Ticket o sprint en proceso | primary-soft | primary | En proceso |
| Ticket rechazado | red-soft | danger | Rechazado |
| Finalizado | success-soft | success | Finalizado |
| Prioridad baja | silver | charcoal | Baja |
| Prioridad media | gold-soft | warning | Media |
| Prioridad alta | red-soft | danger | Alta |

Categorías: Tarea, Mejora, Error con etiqueta visible; no son estados. Rol y permiso también se expresan en texto, no únicamente colores. El rojo decorativo no debe parecer una alerta en formularios. El botón destructivo es una excepción contextual, nunca un CTA primario alternativo junto al principal.

## 7. Accesibilidad y estados transversales

- Meta de contraste: 4.5:1 para texto normal, 3:1 para texto grande y elementos funcionales. Verificar combinaciones efectivamente usadas; no afirmar certificación de accesibilidad solo por tokens.
- Foco visible: anillo primary de 2px separado por 2px blancos; no quitar outline sin reemplazo.
- El padding compacto original se conserva, pero área interactiva mínima acordada de 44x44px para acciones táctiles.
- Carga, vacío, error, éxito, validación, sesión expirada, 403 y 404 diseñados en cada módulo. Mensajes en español.
- No borrar datos ingresados por un error del servidor. Botones bloqueados mientras se envía para evitar duplicados; comunicar por qué están deshabilitados.
- Operación por teclado; arrastrar tickets es opcional y requiere alternativa por botón/selector. Respetar reducción de movimiento.
- Validar 375px, 768px y 1440px; a 200% de zoom sin pérdida de controles. Kanban móvil con selector de estado o scroll interno etiquetado; no desbordamiento global.

## 8. Implementación futura y revisión

I1 define tokens únicos y componentes en core/shared (UT-04). I2 e I3 consumen esos componentes, no inventan nuevas paletas por módulo. Traducir inventario de tokens a integración Tailwind según versión elegida; no añadir CSS de aplicación en esta fase.

[Mapa de pantallas y dueños](screens.md) y [checklist de revisión](review-checklist.md). En todo PR visual, adjuntar captura y estados responsive; en todo PR funcional, demostrar API real. Si UI o API faltan, la funcionalidad no se considera terminada.
