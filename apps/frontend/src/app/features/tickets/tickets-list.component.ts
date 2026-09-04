import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TicketsService, STATUS_ES, CATEGORY_ES, PRIORITY_ES } from './tickets.service';
import { ApiService, errorMessage } from '../../core/api.service';
import { TicketFormModal } from './ticket-form-modal.component';
import type { Ticket, TicketCategory, TicketPriority, TicketStatus, User } from '../../core/api.service';

@Component({
  selector: 'app-tickets-list',
  imports: [FormsModule, RouterLink, TicketFormModal],
  template: ` <span class="eyebrow">EL TRABAJO DEL EQUIPO</span>
    <div class="title-row">
      <div>
        <h1 class="page-title">Tickets</h1>
        <p class="page-description">Organiza, asigna y da seguimiento al trabajo pendiente.</p>
      </div>
      <button class="primary" (click)="openCreate()">+ Nuevo ticket</button>
    </div>
    @if (error()) {
      <p class="alert error" role="alert">{{ error() }}</p>
    }
    <section class="card">
      <form class="filter-row" (ngSubmit)="applyFilters()">
        <input
          id="search"
          name="search"
          [(ngModel)]="filters.search"
          placeholder="Buscar por título o descripción…"
          aria-label="Buscar tickets"
        />
        <select name="status" [(ngModel)]="filters.status" aria-label="Filtrar por estado">
          <option value="">Estado</option>
          @for (key of statusKeys; track key) {
            <option [value]="key">{{ STATUS_ES[key] }}</option>
          }
        </select>
        <select name="priority" [(ngModel)]="filters.priority" aria-label="Filtrar por prioridad">
          <option value="">Prioridad</option>
          @for (key of priorityKeys; track key) {
            <option [value]="key">{{ PRIORITY_ES[key] }}</option>
          }
        </select>
        <select name="category" [(ngModel)]="filters.category" aria-label="Filtrar por categoría">
          <option value="">Categoría</option>
          @for (key of categoryKeys; track key) {
            <option [value]="key">{{ CATEGORY_ES[key] }}</option>
          }
        </select>
        <button class="secondary">Filtrar</button>
        <button type="button" class="secondary" (click)="clearFilters()">Limpiar</button>
        <span class="muted">{{ total() }} tickets</span>
      </form>
      @if (loading()) {
        <p class="empty" role="status">Cargando tickets…</p>
      } @else if (!tickets().length) {
        <p class="empty">No hay tickets que coincidan con los filtros.</p>
      } @else {
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>TICKET</th>
                <th>ESTADO</th>
                <th>PRIORIDAD</th>
                <th>RESPONSABLE</th>
              </tr>
            </thead>
            <tbody>
              @for (t of tickets(); track t.id) {
                <tr>
                  <td>#{{ t.id }}</td>
                  <td>
                    <a class="ticket-link" [routerLink]="['/tickets', t.id]">
                      <strong>{{ t.title }}</strong>
                      <small class="muted">{{ CATEGORY_ES[t.category] }}</small>
                    </a>
                  </td>
                  <td>
                    <span class="tag status-{{ t.status }}">{{
                      STATUS_ES[t.status]
                    }}</span>
                  </td>
                  <td>
                    <span class="tag priority-{{ t.priority }}">{{
                      PRIORITY_ES[t.priority]
                    }}</span>
                  </td>
                  <td>{{ t.assignee?.fullName || 'Sin asignar' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="pagination">
          <span class="muted">Página {{ page() }} de {{ lastPage() }}</span>
          <button class="secondary" [disabled]="page() <= 1" (click)="load(page() - 1)">
            Anterior
          </button>
          <button class="secondary" [disabled]="page() >= lastPage()" (click)="load(page() + 1)">
            Siguiente
          </button>
        </div>
      }
    </section>
    @if (creating()) {
      <app-ticket-form-modal
        mode="create"
        [users]="users()"
        (saved)="onCreated($event)"
        (closeRequest)="creating.set(false)"
      />
    }`,
})
export class TicketsList {
  api = inject(ApiService);
  service = inject(TicketsService);
  protected readonly STATUS_ES = STATUS_ES;
  protected readonly CATEGORY_ES = CATEGORY_ES;
  protected readonly PRIORITY_ES = PRIORITY_ES;
  protected readonly statusKeys = Object.keys(STATUS_ES) as TicketStatus[];
  protected readonly priorityKeys = Object.keys(PRIORITY_ES) as TicketPriority[];
  protected readonly categoryKeys = Object.keys(CATEGORY_ES) as TicketCategory[];

  tickets = signal<Ticket[]>([]);
  users = signal<User[]>([]);
  total = signal(0);
  page = signal(1);
  lastPage = signal(1);
  loading = signal(false);
  creating = signal(false);
  error = signal('');
  filters = {
    search: '',
    status: '' as TicketStatus | '',
    priority: '' as TicketPriority | '',
    category: '' as TicketCategory | '',
  };

  async ngOnInit() {
    const role = this.api.user()?.role?.slug;
    if (role === 'product_owner' || role === 'scrum_master') {
      try {
        this.users.set((await this.api.get<{ data: User[] }>('/tickets/assignable-users')).data);
      } catch {
        this.users.set([]);
      }
    }
    await this.load();
  }

  async load(page = 1) {
    this.loading.set(true);
    this.error.set('');
    try {
      const r = await this.service.list({
        page,
        search: this.filters.search.trim() || undefined,
        status: this.filters.status || undefined,
        priority: this.filters.priority || undefined,
        category: this.filters.category || undefined,
      });
      this.tickets.set(r.data);
      this.total.set(r.meta.total);
      this.page.set(r.meta.currentPage);
      this.lastPage.set(Math.max(1, r.meta.lastPage));
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }

  applyFilters() {
    this.load(1);
  }

  clearFilters() {
    this.filters = { search: '', status: '', priority: '', category: '' };
    this.load(1);
  }

  openCreate() {
    this.error.set('');
    this.creating.set(true);
  }

  async onCreated() {
    this.creating.set(false);
    await this.load();
  }
}
