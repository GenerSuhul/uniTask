# Costos y aprobación — UT-23

Responsable: I3, Erik (@EgarciaR04). Issue [#23](https://github.com/GenerSuhul/uniTask/issues/23).

Estado: **estimación para pedir aprobación; no se ha provisionado ni contratado nada**. No hay gasto incurrido.

## 1. Advertencia sobre las cifras

Los precios de Azure cambian por región, por fecha y por tipo de suscripción. Las cifras de este documento son **órdenes de magnitud para decidir**, no una cotización. Antes de crear cualquier recurso hay que confirmarlas en la [calculadora de precios de Azure](https://azure.microsoft.com/pricing/calculator/) con la región y la suscripción reales, y adjuntar esa estimación al PR de UT-23.

No se aprueba un plan con cifras de memoria. Se aprueba con la estimación exportada de la calculadora.

## 2. Estimación mensual

Supuestos: región East US 2, precios de pago por uso sin compromiso, un solo entorno, uso de demostración (unas pocas horas de tráfico real al mes, pero recursos encendidos todo el mes).

| Recurso | Configuración | Estimación mensual (USD) | Notas |
|---|---|---|---|
| Static Web Apps | Free | 0 | Suficiente para el ejercicio. Sin dominio propio |
| App Service | Plan B1 Basic, Linux | ~13 | Se cobra por el plan, encendido, aunque no haya tráfico |
| MySQL Flexible Server | Burstable B1ms, cómputo | ~12 a 15 | El componente más caro y el más variable por región |
| MySQL Flexible Server | 20 GiB de almacenamiento | ~2 a 3 | Mínimo del servicio |
| MySQL Flexible Server | Copias de seguridad, 7 días | 0 | El almacenamiento de respaldo hasta el tamaño de la base está incluido |
| Azure DevOps Pipelines | Nivel gratuito para proyecto privado | 0 | Sujeto a cuota de minutos; ver [pipelines](pipelines.md#7-costo-del-propio-azure-pipelines) |
| Salida de datos | Volumen de demostración | ~0 | Los primeros 100 GiB al mes son gratuitos |
| **Total** | | **~27 a 31 USD al mes** | |

Lo que domina el costo son los dos recursos que están encendidos todo el mes: el plan de App Service y el cómputo de MySQL. El tráfico de la demo es irrelevante frente a eso.

## 3. Formas de reducirlo

En orden de utilidad real:

1. **Azure for Students.** Con correo institucional válido da crédito inicial sin tarjeta de crédito y acceso a niveles gratuitos. Para un proyecto universitario de un mes, es probable que cubra el gasto completo. **Es la vía recomendada**: hay que verificar la elegibilidad del correo de la universidad antes que cualquier otra cosa.
2. **Apagar los recursos entre sesiones de trabajo.** El App Service puede detenerse y el MySQL Flexible Server admite `stop`, que suspende el cobro de cómputo (el almacenamiento se sigue cobrando). Un servidor detenido se reanuda automáticamente a los 7 días. Si sólo se usa en las semanas de desarrollo y demostración, el costo real cae bastante por debajo de la estimación.
3. **Provisionar tarde.** Nada obliga a tener Azure encendido durante todo el desarrollo. UT-24 es de la fase de Entrega: los recursos pueden crearse pocos días antes de la demostración y borrarse después.
4. **Borrar el grupo de recursos al terminar.** Todo está en `rg-unitask-demo`; borrar ese grupo elimina el gasto por completo. Es la razón por la que el plan usa un único grupo.

Lo que **no** se hace para ahorrar: usar el plan F1 Free del App Service (no admite Always On, la instancia se duerme y la demostración falla en vivo), ni abrir el firewall de MySQL a todo Internet para saltarse la configuración de red.

## 4. Alternativa si no se aprueba el gasto

El proyecto no se bloquea. UT-23 es un plan y una investigación; UT-24 es la ejecución. Si no hay aprobación:

- UT-23 se entrega completo igual: el plan, el diseño del pipeline y la investigación de los servicios son la parte que evalúa el docente en el temario de Azure.
- UT-24 se entrega como demostración local documentada, indicando **de forma explícita** que no hay despliegue en Azure. El criterio de la Issue es claro: no se marca terminado si sólo funciona en local. Se registra como pendiente, no como hecho.
- No se sustituye Azure por otro proveedor gratuito sin acordarlo con el equipo y el docente: el requisito nombra Azure.

## 5. Riesgos de costo

| Riesgo | Mitigación |
|---|---|
| Olvidar los recursos encendidos después de la entrega | Borrar `rg-unitask-demo` el mismo día de la demostración. Anotarlo como tarea de cierre |
| Escalar el App Service "para probar" y no volver atrás | Cambiar de plan sólo con acuerdo del equipo; revisar el costo al final de cada semana |
| Activar alta disponibilidad de MySQL por defecto | Está desactivada de forma explícita en el [plan](deployment-plan.md#23-azure-database-for-mysql--flexible-server). Duplica el costo del servidor |
| Crear recursos en regiones distintas | Todo en una sola región; cruzar regiones añade costo de salida de datos |
| Crédito de estudiante agotado sin aviso | Configurar una alerta de presupuesto |

**Alerta de presupuesto**: crear en Cost Management un presupuesto mensual de 35 USD sobre el grupo de recursos, con avisos por correo al 50%, 80% y 100%. Es gratuito y es la única defensa automática contra un gasto no visto.

## 6. Qué se aprueba

Antes de ejecutar el paso 1 del [orden de despliegue](deployment-plan.md#4-orden-de-despliegue), el equipo debe aprobar de forma explícita:

- [ ] Crear el grupo de recursos `rg-unitask-demo` en una única región.
- [ ] Un plan de App Service B1 Basic Linux.
- [ ] Un MySQL Flexible Server Burstable B1ms con 20 GiB, sin alta disponibilidad.
- [ ] Un Static Web App en nivel Free.
- [ ] Un presupuesto de 35 USD al mes con alertas.
- [ ] Quién paga y con qué suscripción: Azure for Students, o suscripción de un integrante.
- [ ] La fecha de borrado de los recursos después de la demostración.

Sin estas casillas marcadas por el equipo, **no se crea ningún recurso**. La aprobación se registra como comentario en la Issue [#23](https://github.com/GenerSuhul/uniTask/issues/23), no de palabra.
