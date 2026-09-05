import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService, AppNotification, errorMessage } from '../core/api.service';

@Component({
  selector: 'app-notifications',
  imports: [DatePipe],
  template: ` <div class="notifications">
    <button
      class="notification-trigger"
      type="button"
      aria-label="Abrir notificaciones"
      [attr.aria-expanded]="open()"
      (click)="toggle()"
    >
      ♢
      @if (unread()) {
        <span class="notification-badge">{{ unread() > 9 ? '9+' : unread() }}</span>
      }
    </button>
    @if (open()) {
      <section class="notification-panel" aria-label="Notificaciones recientes">
        <header>
          <div>
            <strong>Notificaciones</strong><small>{{ unread() }} sin leer</small>
          </div>
          @if (unread()) {
            <button class="text-button" type="button" (click)="markAll()">Marcar todas</button>
          }
        </header>
        @if (error()) {
          <p class="alert error" role="alert">{{ error() }}</p>
        }
        <div class="notification-list">
          @for (item of items(); track item.id) {
            <button
              type="button"
              class="notification-item"
              [class.unread]="!item.readAt"
              (click)="openNotification(item)"
            >
              <span class="notification-dot" aria-hidden="true"></span>
              <span
                ><strong>{{ item.title }}</strong
                ><small>{{ item.message }}</small
                ><time>{{ item.createdAt | date: 'short' }}</time></span
              >
            </button>
          } @empty {
            <p class="empty">Aquí aparecerán asignaciones y cambios de tus tickets.</p>
          }
        </div>
        <button class="notification-refresh text-button" type="button" (click)="load()">
          Actualizar
        </button>
      </section>
    }
  </div>`,
})
export class NotificationsComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private router = inject(Router);
  private intervalId?: number;
  items = signal<AppNotification[]>([]);
  unread = signal(0);
  open = signal(false);
  error = signal('');

  ngOnInit() {
    void this.load();
    this.intervalId = window.setInterval(() => void this.load(), 30_000);
  }

  ngOnDestroy() {
    if (this.intervalId) window.clearInterval(this.intervalId);
  }

  async toggle() {
    this.open.update((value) => !value);
    if (this.open()) await this.load();
  }

  async load() {
    try {
      const response = await this.api.get<{ data: AppNotification[]; unread: number }>(
        '/notifications',
      );
      this.items.set(response.data);
      this.unread.set(response.unread);
      this.error.set('');
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  async markAll() {
    try {
      await this.api.mutate('PUT', '/notifications/read-all');
      this.items.update((items) =>
        items.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })),
      );
      this.unread.set(0);
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }

  async openNotification(item: AppNotification) {
    try {
      if (!item.readAt) {
        await this.api.mutate('PUT', `/notifications/${item.id}/read`);
        this.items.update((items) =>
          items.map((current) =>
            current.id === item.id ? { ...current, readAt: new Date().toISOString() } : current,
          ),
        );
        this.unread.update((value) => Math.max(0, value - 1));
      }
      this.open.set(false);
      if (item.ticketId) await this.router.navigate(['/tickets', item.ticketId]);
    } catch (error) {
      this.error.set(errorMessage(error));
    }
  }
}
