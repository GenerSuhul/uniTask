import { defineConfig } from '@adonisjs/cors'
import env from '#start/env'
export default defineConfig({
  enabled: true,
  origin: [new URL(env.get('FRONTEND_URL')).origin],
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  headers: ['Content-Type', 'X-XSRF-TOKEN', 'Accept'],
  credentials: true,
  maxAge: 90,
})
