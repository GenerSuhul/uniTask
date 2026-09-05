import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const values = Object.fromEntries(
  readFileSync(resolve(root, '.env'), 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.includes('='))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]),
)
const result = spawnSync(
  'docker',
  ['exec', '-e', 'MYSQL_PWD', 'unitask-db-1', 'mysql', '-uroot', '-e', 'CREATE DATABASE IF NOT EXISTS unitask_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci; GRANT ALL PRIVILEGES ON unitask_test.* TO \'unitask\'@\'%\';'],
  { env: { ...process.env, MYSQL_PWD: values.DB_ROOT_PASSWORD }, encoding: 'utf8' },
)
if (result.status !== 0) throw new Error(result.stderr || 'No se pudo preparar unitask_test')

for (const args of [
  ['ace', 'migration:fresh', '--force'],
  ['ace', 'db:seed'],
]) {
  const command = spawnSync(process.execPath, args, {
    cwd: resolve(root, 'apps/backend'),
    env: { ...process.env, NODE_ENV: 'test' },
    encoding: 'utf8',
    stdio: 'inherit',
  })
  if (command.status !== 0) {
    throw new Error(`Falló la preparación aislada: node ${args.join(' ')}`)
  }
}

console.log('Base aislada unitask_test recreada, migrada y sembrada.')
