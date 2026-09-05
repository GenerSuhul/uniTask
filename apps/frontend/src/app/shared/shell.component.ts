import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ApiService, errorMessage } from '../core/api.service';
import { NotificationsComponent } from './notifications.component';
@Component({
  selector: 'app-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, NotificationsComponent],
  template: ` <div class="workspace">
    <aside class="sidebar">
      <a class="brand" routerLink="/home"><span class="brand-icon">u.</span>uniTask</a>
      <div class="workspace-label">ESPACIO UMG <span class="tag">EQUIPO</span></div>
      <nav aria-label="Navegación principal">
        <a routerLink="/home" routerLinkActive="selected">⌂ <span>Mi espacio</span></a>
        <a routerLink="/resumen" routerLinkActive="selected">◧ <span>Resumen</span></a>
        <a routerLink="/tickets" routerLinkActive="selected">▤ <span>Tickets</span></a>
        <a routerLink="/backlog" routerLinkActive="selected">≡ <span>Backlog</span></a>
        <a routerLink="/sprints" routerLinkActive="selected">◈ <span>Sprints</span></a>
        <a routerLink="/team" routerLinkActive="selected">♧ <span>Equipo Scrum</span></a>
        @if (api.user()?.role?.slug === 'product_owner') {
          <a routerLink="/users" routerLinkActive="selected">◎ <span>Cuentas y roles</span></a>
        }
        <a routerLink="/profile" routerLinkActive="selected">○ <span>Mi perfil</span></a>
      </nav>
      <div class="sidebar-note">
        <span class="eyebrow">PASO A PASO</span>
        <p>Pequeños avances.<br />Grandes resultados.</p>
        <span class="muted">Un equipo, un mismo objetivo.</span>
      </div>
      <div class="sidebar-bottom">
        <span class="avatar">{{ api.user()?.fullName?.slice(0, 1) }}</span>
        <div>
          <strong>{{ api.user()?.fullName }}</strong
          ><small>{{ api.user()?.role?.name }}</small>
        </div>
      </div>
    </aside>
    <div class="workspace-content">
      <header class="workspace-top">
        <span>Mi equipo <span class="muted"> / uniTask</span></span>
        <div class="top-actions">
          <app-notifications />
          <button class="text-button" (click)="logout()">Cerrar sesión ↗</button>
        </div>
      </header>
      @if (error()) {
        <p class="alert error" role="alert">{{ error() }}</p>
      }
      <main class="content"><router-outlet /></main>
      <footer class="workspace-footer">
        uniTask · Construido para colaborar <span>UMG · Ingeniería en Sistemas</span>
      </footer>
    </div>
  </div>`,
})
export class ShellComponent {
  api = inject(ApiService);
  router = inject(Router);
  error = signal('');
  async logout() {
    try {
      await this.api.logout();
      await this.router.navigateByUrl('/login');
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }
}
