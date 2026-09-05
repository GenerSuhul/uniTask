import { randomBytes } from 'node:crypto'
import { existsSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const root = resolve(import.meta.dirname, '..')
const backend = resolve(root, 'apps/backend/.env')
const compose = resolve(root, '.env')
if (existsSync(backend) !== existsSync(compose)) {
  throw new Error('Configuración parcial detectada. Conserva o elimina ambos .env manualmente.')
}
if (!existsSync(backend)) {
  const db = randomBytes(24).toString('hex')
  const admin = randomBytes(18).toString('base64url')
  writeFileSync(compose, `DB_PASSWORD=${db}\nDB_ROOT_PASSWORD=${randomBytes(32).toString('hex')}\nDB_PORT=3308\n`, { mode: 0o600 })
  writeFileSync(backend, `NODE_ENV=development\nPORT=3333\nHOST=127.0.0.1\nLOG_LEVEL=info\nAPP_KEY=${randomBytes(32).toString('base64')}\nAPP_URL=http://localhost:3333\nFRONTEND_URL=http://localhost:5174\nSESSION_DRIVER=database\nDB_HOST=127.0.0.1\nDB_PORT=3308\nDB_USER=unitask\nDB_PASSWORD=${db}\nDB_DATABASE=unitask\nSMTP_HOST=127.0.0.1\nSMTP_PORT=1025\nSMTP_SECURE=false\nMAIL_FROM=UniTask <no-reply@unitask.local>\nDEMO_PASSWORD=${admin}\n`, { mode: 0o600 })
  mkdirSync(resolve(root, '.local'), { recursive: true })
  writeFileSync(resolve(root, '.local/ACCESO-LOCAL.txt'), `Solo desarrollo local. No publicar.\nURL: http://localhost:5174\nUsuario: gener@unitask.local\nContraseña: ${admin}\nBuzón de recuperación: http://localhost:8025\n`, { mode: 0o600 })
}
const testEnv = resolve(root, 'apps/backend/.env.test')
{
  const values = readFileSync(backend, 'utf8')
    .replace('NODE_ENV=development', 'NODE_ENV=test')
    .replace('PORT=3333', 'PORT=3334')
    .replace('SESSION_DRIVER=database', 'SESSION_DRIVER=memory')
    .replace('DB_DATABASE=unitask', 'DB_DATABASE=unitask_test')
  writeFileSync(testEnv, values, { mode: 0o600 })
}
console.log('Configuración local conservada. Entorno de prueba aislado listo para preparar.')
