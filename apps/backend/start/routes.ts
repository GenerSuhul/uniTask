import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'
import db from '@adonisjs/lucid/services/db'
const Auth = () => import('#controllers/auth_controller')
const Users = () => import('#controllers/users_controller')
const Tickets = () => import('#controllers/tickets_controller')
const TicketComments = () => import('#controllers/ticket_comments_controller')
const Teams = () => import('#controllers/teams_controller')
const Notifications = () => import('#controllers/notifications_controller')
const Sprints = () => import('#controllers/sprints_controller')
const Backlog = () => import('#controllers/backlog_controller')
const Dashboard = () => import('#controllers/dashboard_controller')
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
        router.get('/tickets/:id/sprints', [Sprints, 'ticketParticipations'])
        router.get('/backlog', [Backlog, 'index'])
        router.get('/dashboard', [Dashboard, 'index'])
        router.get('/sprints', [Sprints, 'index'])
        router.get('/sprints/:id', [Sprints, 'show'])
        router.get('/sprints/:id/members', [Sprints, 'members'])
        router.get('/sprints/:id/tickets', [Sprints, 'tickets'])
        router.get('/sprints/:id/board', [Sprints, 'board'])
        router.get('/sprints/:id/summary', [Sprints, 'summary'])
        // Conducir un sprint queda en manos del Product Owner o de un Scrum Master.
        // La pertenencia y el rol dentro del sprint los revalida el servicio.
        router
          .group(() => {
            router.post('/sprints', [Sprints, 'store'])
            router.put('/sprints/:id', [Sprints, 'update'])
            router.delete('/sprints/:id', [Sprints, 'destroy'])
            router.put('/sprints/:id/status', [Sprints, 'changeStatus'])
            router.get('/sprints/:id/available-users', [Sprints, 'availableUsers'])
            router.post('/sprints/:id/members', [Sprints, 'addMember'])
            router.put('/sprints/:id/members/:userId', [Sprints, 'updateMember'])
            router.delete('/sprints/:id/members/:userId', [Sprints, 'removeMember'])
            router.post('/sprints/:id/tickets', [Sprints, 'attachTickets'])
            router.delete('/sprints/:id/tickets/:ticketId', [Sprints, 'detachTicket'])
          })
          .use(middleware.role(['product_owner', 'scrum_master']))
      })
      .use(middleware.auth())
  })
  .prefix('/api/v1')
