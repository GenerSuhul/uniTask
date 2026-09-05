import { Routes } from '@angular/router';

import { authGuard, ownerGuard } from './core/auth.guard';
export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
    data: { mode: 'login' },
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
    data: { mode: 'forgot' },
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
    data: { mode: 'reset' },
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./shared/shell.component').then((m) => m.ShellComponent),
    children: [
      {
        path: 'home',
        loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'users',
        canActivate: [ownerGuard],
        loadComponent: () =>
          import('./features/users/users.component').then((m) => m.UsersComponent),
      },
      {
        path: 'team',
        loadComponent: () => import('./features/team/team.component').then((m) => m.TeamComponent),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/profile/profile.component').then((m) => m.ProfileComponent),
      },
      {
        path: 'resumen',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.Dashboard),
      },
      {
        path: 'backlog',
        loadComponent: () => import('./features/backlog/backlog.component').then((m) => m.Backlog),
      },
      {
        path: 'sprints',
        loadComponent: () =>
          import('./features/sprints/sprints-list.component').then((m) => m.SprintsList),
      },
      {
        path: 'sprints/:id',
        loadComponent: () =>
          import('./features/sprints/sprint-detail.component').then((m) => m.SprintDetail),
      },
      {
        path: 'tickets',
        loadComponent: () =>
          import('./features/tickets/tickets-list.component').then((m) => m.TicketsList),
      },
      {
        path: 'tickets/:id',
        loadComponent: () =>
          import('./features/tickets/ticket-detail.component').then((m) => m.TicketDetail),
      },
      { path: '', pathMatch: 'full', redirectTo: 'home' },
    ],
  },
  { path: '**', redirectTo: 'home' },
];
