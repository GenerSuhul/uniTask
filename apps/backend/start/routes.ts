import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'
import db from '@adonisjs/lucid/services/db'
const Auth = () => import('#controllers/auth_controller')
const Users = () => import('#controllers/users_controller')
router.get('/api/health', async () => { await db.rawQuery('SELECT 1'); return { status: 'ok', database: 'connected' } })
router.group(() => {
  router.get('/auth/csrf', () => ({ message: 'CSRF cookie ready' }))
  router.post('/auth/login', [Auth, 'login']).use(middleware.rateLimit())
  router.post('/auth/forgot-password', [Auth, 'forgot']).use(middleware.rateLimit())
  router.post('/auth/reset-password', [Auth, 'reset']).use(middleware.rateLimit())
  router.group(() => {
    router.get('/auth/me', [Auth, 'me'])
    router.post('/auth/logout', [Auth, 'logout'])
    router.post('/auth/change-password', [Auth, 'change']).use(middleware.rateLimit())
    router.put('/profile', [Auth, 'profile'])
    router.get('/roles', [Users, 'roles'])
    router.group(() => {
      router.get('/users', [Users, 'index'])
      router.post('/users', [Users, 'store'])
      router.get('/users/:id', [Users, 'show'])
      router.put('/users/:id', [Users, 'update'])
      router.delete('/users/:id', [Users, 'destroy'])
    }).use(middleware.role(['product_owner']))
  }).use(middleware.auth())
}).prefix('/api/v1')
