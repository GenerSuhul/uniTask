# Azure Pipelines — UT-23

Responsable: I3, Erik (@EgarciaR04). Parte del temario de Azure de la [matriz docente](../../docs/planning/teacher-requirements.md#5-azure--erik--integrante-3).

Estado: **investigación y diseño; ningún pipeline creado ni ejecutado**. No existe organización de Azure DevOps configurada para este proyecto.

Aclaración exigida por el criterio de la Issue: **Azure Pipelines no es GitHub Actions**. Son dos productos distintos, de la misma empresa, que resuelven el mismo problema con modelos diferentes. Este documento explica el servicio solicitado. Si el equipo decide más adelante desplegar con Actions por comodidad, esa decisión se registra aparte y no sustituye esta investigación.

## 1. Qué es Azure Pipelines

Azure Pipelines es el servicio de integración y entrega continua de **Azure DevOps**, la plataforma de Microsoft para desarrollo colaborativo (Boards, Repos, Pipelines, Test Plans, Artifacts). Ejecuta automáticamente una secuencia de trabajos cuando ocurre un evento en el repositorio: un commit, un pull request o una programación horaria.

Lo relevante para el proyecto:

- **Es independiente de dónde viva el código.** Puede leer de Azure Repos, GitHub, Bitbucket o un Git genérico. uniTask está en GitHub y aun así puede usar Azure Pipelines conectando el repositorio.
- **Se define como código.** El pipeline vive en un archivo YAML dentro del propio repositorio, versionado junto a la aplicación. Un cambio en el proceso de despliegue se revisa como se revisa el código.
- **Corre sobre agentes.** Un agente es la máquina que ejecuta los pasos. Los *hospedados por Microsoft* son máquinas limpias que se destruyen al terminar; los *autohospedados* son máquinas propias, útiles cuando se necesita acceso a una red privada.

### Vocabulario

| Término | Qué es |
|---|---|
| Pipeline | La definición completa del proceso |
| Stage (etapa) | Bloque grande del proceso: Build, Deploy. Se ejecutan en orden y pueden requerir aprobación |
| Job (trabajo) | Conjunto de pasos que corren en un mismo agente. Los jobs de una etapa pueden ir en paralelo |
| Step / Task (paso / tarea) | La unidad mínima: un comando o una acción preempaquetada como `AzureWebApp@1` |
| Agent (agente) | La máquina que ejecuta un job |
| Artifact (artefacto) | Resultado de una etapa que se guarda y se pasa a la siguiente. Se compila una vez y se despliega ese mismo artefacto |
| Trigger (desencadenador) | El evento que arranca el pipeline |
| Variable group | Conjunto de variables compartidas entre pipelines |
| Service connection | Credencial guardada que autoriza al pipeline a actuar sobre una suscripción de Azure |
| Environment (entorno) | Destino lógico del despliegue; es donde se configuran las aprobaciones manuales |

## 2. Diferencias con GitHub Actions

| | Azure Pipelines | GitHub Actions |
|---|---|---|
| Plataforma | Azure DevOps | GitHub |
| Archivo | `azure-pipelines.yml` en la raíz | `.github/workflows/*.yml` |
| Unidad reutilizable | Task (`AzureWebApp@1`) y template | Action (`azure/webapps-deploy@v3`) |
| Jerarquía | Stage → Job → Step | Job → Step, sin etapas nativas |
| Aprobaciones manuales | Integradas en el objeto Environment | Environments con reviewers, añadido después |
| Secretos | Variables secretas y variable groups, opcionalmente respaldados por Key Vault | Secrets del repositorio, la organización o el entorno |
| Autenticación con Azure | Service connection con service principal o federación de identidad | Igual, mediante `azure/login` |
| Origen del código | Cualquiera | Sólo GitHub |

Se parecen mucho porque Actions nació después e incorporó ideas de Pipelines. La diferencia práctica para uniTask: **Pipelines separa build y deploy en etapas con aprobación entre ellas de forma nativa**, que es exactamente lo que el proyecto necesita para no desplegar a un recurso pago sin autorización.

## 3. Etapas propuestas para uniTask

Cuatro etapas, en el orden que pide la Issue: fuente, validación, build, despliegue.

### Fuente

No es una etapa que se escriba: es la conexión al repositorio y el desencadenador.

- Repositorio: `GenerSuhul/uniTask` en GitHub, mediante service connection.
- Desencadenador de integración continua: `develop` y `main`.
- Desencadenador de pull request: cualquier PR hacia `develop`, que ejecuta sólo Validación y Build.
- Sin despliegue automático desde ramas de trabajo. Una rama `codex/ut-XX` valida y compila, no publica.

### Validación

Corre en cada PR y bloquea la integración si falla. Todo en paralelo, porque no dependen entre sí.

- Instalar dependencias con `npm ci` y la caché de `~/.npm`.
- Lint del backend y del frontend.
- Comprobación de tipos de TypeScript.
- Pruebas unitarias y funcionales del backend contra un MySQL de servicio efímero, no contra la base de Azure.
- Pruebas del frontend en modo headless.
- Revisión de que no se hayan colado secretos: `.env` fuera del repositorio y ausencia de cadenas de conexión en el código.

Regla: **las pruebas nunca tocan la base de datos de la demo.** El pipeline levanta su propio MySQL, ejecuta las migraciones desde cero y lo destruye. Eso además prueba que las migraciones funcionan sobre una base vacía, que es un criterio de UT-10 y UT-17.

### Build

Se ejecuta una sola vez y produce los artefactos que desplegará la etapa siguiente. Compilar de nuevo en despliegue rompería la garantía de que se publica exactamente lo validado.

- Backend: `node ace build --production`, instalar dependencias de producción sobre la salida, empaquetar y publicar como artefacto `api`.
- Frontend: `ng build --configuration production` con `API_BASE_URL` del entorno de destino, publicar como artefacto `web`.

El frontend se compila **por entorno**, porque `API_BASE_URL` se incrusta en el bundle. Si en el futuro hubiera más de un entorno, se compila una vez por cada uno o se pasa a configuración en tiempo de ejecución.

### Despliegue

Depende de que Build termine bien. Se ejecuta sólo desde `main` y **contra un Environment con aprobación manual**.

1. Aprobación manual. El pipeline se detiene y espera a un aprobador designado.
2. Desplegar el backend al App Service con la tarea `AzureWebApp@1`.
3. Ejecutar migraciones contra MySQL con el usuario de migración, desde el agente, con la IP del agente autorizada temporalmente. Alternativa preferible: ejecutarlas como paso de arranque del App Service, cuya IP ya está autorizada.
4. Verificar `GET /health`; si no devuelve 200, fallar la etapa antes de tocar el frontend.
5. Desplegar el frontend al Static Web App.
6. Comprobación posterior: la URL del frontend responde y consume la API.

Si el paso 4 falla, el frontend antiguo sigue en pie y no se publica una interfaz que apunta a un backend roto.

## 4. Esqueleto YAML

Referencia de diseño. **No está probado**; los nombres de tarea y sus versiones se confirman contra la documentación vigente antes de crear el pipeline.

    trigger:
      branches:
        include: [ main, develop ]

    pr:
      branches:
        include: [ develop ]

    variables:
      - group: unitask-comun
      - name: nodeVersion
        value: '20.x'

    stages:
      - stage: Validacion
        displayName: Validación
        jobs:
          - job: Backend
            pool:
              vmImage: ubuntu-latest
            services:
              mysql: mysql8
            steps:
              - task: NodeTool@0
                inputs:
                  versionSpec: $(nodeVersion)
              - script: npm ci
                workingDirectory: apps/backend
              - script: npm run lint
                workingDirectory: apps/backend
              - script: node ace migration:run --force
                workingDirectory: apps/backend
                env:
                  DB_HOST: localhost
                  DB_PASSWORD: $(TEST_DB_PASSWORD)
              - script: npm test
                workingDirectory: apps/backend

          - job: Frontend
            pool:
              vmImage: ubuntu-latest
            steps:
              - task: NodeTool@0
                inputs:
                  versionSpec: $(nodeVersion)
              - script: npm ci
                workingDirectory: apps/frontend
              - script: npm run lint
                workingDirectory: apps/frontend
              - script: npm run test -- --watch=false --browsers=ChromeHeadless
                workingDirectory: apps/frontend

      - stage: Build
        dependsOn: Validacion
        condition: succeeded()
        jobs:
          - job: Empaquetar
            pool:
              vmImage: ubuntu-latest
            steps:
              - script: |
                  npm ci
                  node ace build --production
                workingDirectory: apps/backend
              - publish: apps/backend/build
                artifact: api
              - script: |
                  npm ci
                  npx ng build --configuration production
                workingDirectory: apps/frontend
                env:
                  API_BASE_URL: $(API_BASE_URL)
              - publish: apps/frontend/dist
                artifact: web

      - stage: Despliegue
        dependsOn: Build
        condition: and(succeeded(), eq(variables['Build.SourceBranch'], 'refs/heads/main'))
        jobs:
          - deployment: Publicar
            environment: unitask-demo
            pool:
              vmImage: ubuntu-latest
            strategy:
              runOnce:
                deploy:
                  steps:
                    - download: current
                      artifact: api
                    - task: AzureWebApp@1
                      inputs:
                        azureSubscription: $(serviceConnection)
                        appName: app-unitask-api
                        package: $(Pipeline.Workspace)/api
                    - script: |
                        curl --fail --silent --show-error \
                          https://app-unitask-api.azurewebsites.net/health
                      displayName: Verificar salud de la API
                    - download: current
                      artifact: web
                    - task: AzureStaticWebApp@0
                      inputs:
                        azure_static_web_apps_api_token: $(SWA_DEPLOY_TOKEN)
                        app_location: $(Pipeline.Workspace)/web

Detalles a notar: la etapa de despliegue usa `deployment` en vez de `job`, que es lo que la vincula al `environment` y por tanto a la aprobación manual; y la condición de rama impide que un merge a `develop` publique nada.

## 5. Secretos en el pipeline

- **Nunca en el YAML.** El archivo está en el repositorio y es público para quien tenga acceso.
- Los valores sensibles se guardan como variables secretas del pipeline o en un variable group. Una vez marcadas como secretas, Azure DevOps no las vuelve a mostrar y las enmascara en los registros.
- Las variables secretas no se exponen como variables de entorno automáticamente: hay que pasarlas de forma explícita al paso con `env:`. Es una protección deliberada contra el volcado accidental de todo el entorno en un log.
- La conexión con Azure se hace con una **service connection**, no con usuario y contraseña. Lo recomendable es federación de identidad de carga de trabajo, que no guarda ningún secreto de larga duración; un service principal con secreto es la alternativa, con rotación anotada.
- Alcance mínimo: la service connection sólo tiene permiso sobre `rg-unitask-demo`, no sobre la suscripción entera.
- Un pipeline disparado desde un fork de un PR **no** recibe secretos. Es el comportamiento por defecto y no se cambia.

## 6. Aprobaciones y controles

Se configuran en el **Environment**, no en el YAML, para que cambiar quién aprueba no requiera modificar código.

| Control | Configuración prevista |
|---|---|
| Aprobación manual | Al menos un aprobador designado antes de la etapa de despliegue. Quien ejecutó el pipeline no puede autoaprobarse |
| Ramas permitidas | Sólo `main` puede desplegar al entorno de demo |
| Ventana de espera | Sin límite estricto; el pipeline espera la aprobación |
| Comprobación posterior | `GET /health` debe responder 200 o la etapa falla |

Esto es lo que hace compatible el pipeline con la regla del proyecto de no gastar sin autorización: aunque el pipeline exista y esté conectado, no toca un recurso pago hasta que una persona lo apruebe.

## 7. Costo del propio Azure Pipelines

Azure DevOps ofrece un nivel gratuito para proyectos públicos y una cuota mensual limitada de minutos de agente hospedado por Microsoft para proyectos privados. uniTask es privado, así que aplica la cuota limitada; para un proyecto de este tamaño alcanza. En algunas suscripciones nuevas el nivel gratuito de trabajos paralelos requiere solicitarlo a Microsoft mediante un formulario, con días de espera.

**Verificar la cuota vigente y solicitar el nivel gratuito con antelación** antes de depender del pipeline para la demostración. Un pipeline que no puede ejecutarse el día de la entrega es peor que no tenerlo.

## 8. Estado y qué falta

| Elemento | Estado |
|---|---|
| Investigación del servicio | Hecha, en este documento |
| Diseño de etapas | Hecho |
| Esqueleto YAML | Redactado, sin probar |
| Organización de Azure DevOps | No creada |
| Service connection | No creada |
| Environment con aprobación | No creado |
| Ejecución del pipeline | Nunca ejecutado |

El pipeline no puede probarse hasta que UT-01 y UT-04 produzcan código compilable: hoy no hay `package.json` que instalar ni build que ejecutar.
