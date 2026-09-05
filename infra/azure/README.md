# Azure — plan de despliegue de uniTask

Responsable: I3, Erik (@EgarciaR04). Issues [#23](https://github.com/GenerSuhul/uniTask/issues/23) (plan) y [#24](https://github.com/GenerSuhul/uniTask/issues/24) (ejecución).

**Estado: planificado. No se ha provisionado ni contratado ningún recurso de Azure, y no hay gasto incurrido.** Nada de lo descrito aquí se ejecuta antes de la aprobación de costos.

## Documentos

| Documento | Contenido |
|---|---|
| [Plan de despliegue](deployment-plan.md) | Arquitectura, los tres servicios y su configuración, variables por entorno, orden de despliegue y qué queda fuera de alcance |
| [Azure Pipelines](pipelines.md) | Qué es el servicio, en qué se diferencia de GitHub Actions, etapas fuente/validación/build/despliegue, esqueleto YAML, secretos y aprobaciones |
| [Costos y aprobación](costs.md) | Estimación mensual, formas de reducirla, riesgos y la lista de lo que el equipo debe aprobar antes de crear recursos |
| [Operaciones](operations.md) | Secretos, HTTPS y CORS, migraciones, copias de seguridad, reversión y riesgos operativos |
| [Verificación en Azure](../../docs/qa/azure-verification.md) | Lista de comprobación de UT-24, para ejecutar sobre la URL real |

## Resumen de la decisión

| Componente | Servicio | Motivo |
|---|---|---|
| Frontend Angular | Static Web Apps, nivel Free | Hosting estático con HTTPS y CDN incluidos, sin costo |
| Backend AdonisJS | App Service Linux, plan B1 | Aplicación Node persistente con Always On. El plan Free duerme la instancia y rompe la demostración |
| Base de datos | MySQL Flexible Server, Burstable B1ms | El Single Server está en retiro. Burstable es el nivel más barato con TLS y copias automáticas |
| Integración y entrega | Azure Pipelines | Es el servicio que pide el temario. Separa build y despliegue con aprobación manual entre etapas |

Costo estimado: **entre 27 y 31 USD al mes**, dominado por el plan de App Service y el cómputo de MySQL. Se puede reducir mucho con Azure for Students y apagando los recursos entre sesiones. Las cifras se confirman con la calculadora oficial antes de aprobar; ver [costos](costs.md#1-advertencia-sobre-las-cifras).

## Antes de provisionar

1. Verificar la elegibilidad para Azure for Students con el correo institucional.
2. Confirmar precios reales en la calculadora de Azure para la región elegida.
3. Obtener la [aprobación explícita del equipo](costs.md#6-qué-se-aprueba), registrada como comentario en la Issue #23.
4. Configurar la alerta de presupuesto **antes** de crear el primer recurso de pago.

## Dependencias abiertas

UT-01 fija las versiones de Node y AdonisJS y la ruta de salida del build del backend; UT-04 fija la versión de Angular y su carpeta de salida. Los valores que dependen de ellas están marcados en el plan como pendientes. El resto del plan no espera a nadie y está cerrado.
