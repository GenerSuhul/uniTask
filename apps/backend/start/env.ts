import { Env } from '@adonisjs/core/env'
export default await Env.create(new URL('../', import.meta.url), {
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(), HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),
  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),
  FRONTEND_URL: Env.schema.string({ format: 'url', tld: false }),
  SESSION_DRIVER: Env.schema.enum(['database'] as const),
  DB_HOST: Env.schema.string(), DB_PORT: Env.schema.number(),
  DB_USER: Env.schema.string(), DB_PASSWORD: Env.schema.secret(),
  DB_DATABASE: Env.schema.string(),
  SMTP_HOST: Env.schema.string(), SMTP_PORT: Env.schema.number(),
  SMTP_SECURE: Env.schema.boolean.optional(),
  SMTP_USER: Env.schema.string.optional(), SMTP_PASSWORD: Env.schema.secret.optional(),
  MAIL_FROM: Env.schema.string(),
  DEMO_PASSWORD: Env.schema.secret.optional(),
})
