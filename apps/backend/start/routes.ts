import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'
import db from '@adonisjs/lucid/services/db'
const Auth = () => import('#controllers/auth_controller')
const Users = () => import('#controllers/users_controller')
const Tickets = () => import('#controllers/tickets_controller')
const TicketComments = () => import('#controllers/ticket_comments_controller')
const Teams = () => import('#controllers/teams_controller')
const Notifications = () => import('#controllers/notifications_controller')
router.get('/api/health', async () => {
  await db.rawQuery('SELECT 1')
  return { status: 'ok', database: 'connected' }
})
router
  .group(() => {
    router.get('/auth/csrf', () => ({ message: 'CSRF cookie ready' }))
    router.post('/auth/login', [Auth, 'login']).use(middleware.rateLimit())
    router.post('/auth/forgot-password', [Auth, 'forgot']).use(middleware.rateLimit())
    router.post('/auth/reset-password', [Auth, 'reset']).use(middleware.rateLimit())
    router
      .group(() => {
        router.get('/auth/me', [Auth, 'me'])
        router.post('/auth/logout', [Auth, 'logout'])
        router.post('/auth/change-password', [Auth, 'change']).use(middleware.rateLimit())
        router.put('/profile', [Auth, 'profile'])
        router.get('/roles', [Users, 'roles'])
        router.get('/teams', [Teams, 'index'])
        router.get('/notifications', [Notifications, 'index'])
        router.put('/notifications/read-all', [Notifications, 'markAllRead'])
        router.put('/notifications/:id/read', [Notifications, 'markRead'])
        router
          .group(() => {
            router.post('/teams', [Teams, 'store'])
            router.put('/teams/:id', [Teams, 'update'])
            router.get('/teams/:id/available-users', [Teams, 'availableUsers'])
            router.post('/teams/:id/members', [Teams, 'addMember'])
            router.delete('/teams/:id/members/:userId', [Teams, 'removeMember'])
          })
          .use(middleware.role(['product_owner']))
        router
          .group(() => {
            router.get('/users', [Users, 'index'])
            router.post('/users', [Users, 'store'])
            router.get('/users/:id', [Users, 'show'])
            router.put('/users/:id', [Users, 'update'])
            router.delete('/users/:id', [Users, 'destroy'])
          })
          .use(middleware.role(['product_owner']))
        router.get('/tickets', [Tickets, 'index'])
        router.post('/tickets', [Tickets, 'store'])
        router
          .get('/tickets/assignable-users', [Tickets, 'assignableUsers'])
          .use(middleware.role(['product_owner', 'scrum_master']))
        router.get('/tickets/:id', [Tickets, 'show'])
        router.put('/tickets/:id', [Tickets, 'update'])
        router.get('/tickets/:id/comments', [TicketComments, 'index'])
        router.post('/tickets/:id/comments', [TicketComments, 'store'])
        router.get('/tickets/:id/history', [Tickets, 'history'])
        router.post('/tickets/:id/status', [Tickets, 'changeStatus'])
        router
          .delete('/tickets/:id', [Tickets, 'destroy'])
          .use(middleware.role(['product_owner', 'scrum_master']))
        router
          .put('/tickets/:id/assignee', [Tickets, 'assign'])
          .use(middleware.role(['product_owner', 'scrum_master']))
      })
      .use(middleware.auth())
  })
  .prefix('/api/v1')
