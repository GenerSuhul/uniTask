import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../../core/api.service';
import type { Ticket, TicketCategory, TicketPriority } from '../../core/api.service';
import { SprintsService } from '../sprints/sprints.service';
import { STATUS_ES, PRIORITY_ES, CATEGORY_ES } from '../tickets/tickets.service';

@Component({
  selector: 'app-backlog',
  imports: [FormsModule, RouterLink],
  template: ` <span class="eyebrow">TRABAJO POR PLANIFICAR</span>
    <div class="title-row">
      <div>
        <h1 class="page-title">Backlog</h1>
        <p class="page-description">
          Tickets que todavía no pertenecen a ningún sprint, incluidos los que volvieron al cerrarse
          uno.
        </p>
      </div>
    </div>

    @if (error()) {
      <p class="alert error" role="alert">{{ error() }}</p>
    }

    <section class="card">
      <form class="filter-row" (ngSubmit)="reload()">
        <input
          name="search"
          [(ngModel)]="filters.search"
          placeholder="Buscar por título o descripción…"
          aria-label="Buscar en el backlog"
        />
        <select name="origin" [(ngModel)]="filters.origin" aria-label="Filtrar por origen">
          <option value="">Origen</option>
          <option value="pendiente">Nunca planificado</option>
          <option value="devuelto">Devuelto de un sprint</option>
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
        <button type="button" class="secondary" (click)="clear()">Limpiar</button>
      </form>

      <div class="backlog-counts">
        <span class="tag">{{ counts().pendiente }} nunca planificados</span>
        <span class="tag gold">{{ counts().devuelto }} devueltos</span>
        <span class="muted">{{ total() }} en total</span>
      </div>

      @if (loading()) {
        <p class="empty" role="status">Cargando backlog…</p>
      } @else if (!tickets().length) {
        <p class="empty">
          No hay tickets en el backlog con estos filtros. Todo el trabajo está planificado o
          terminado.
        </p>
      } @else {
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>TICKET</th>
                <th>ESTADO</th>
                <th>PRIORIDAD</th>
                <th>ORIGEN</th>
                <th>RESPONSABLE</th>
              </tr>
            </thead>
            <tbody>
              @for (t of tickets(); track t.id) {
                <tr>
                  <td>
                    <a class="ticket-link" [routerLink]="['/tickets', t.id]">
                      <strong>#{{ t.id }} {{ t.title }}</strong>
                      <small class="muted">{{ CATEGORY_ES[t.category] }}</small>
                    </a>
                  </td>
                  <td>
                    <span class="tag status-{{ t.status }}">{{ STATUS_ES[t.status] }}</span>
                  </td>
                  <td>
                    <span class="tag priority-{{ t.priority }}">{{ PRIORITY_ES[t.priority] }}</span>
                  </td>
                  <td>
                    @if (t.returnedFromSprint) {
                      <span class="tag gold">Devuelto</span>
                      <small class="muted">de {{ t.returnedFromSprint.name }}</small>
                    } @else {
                      <span class="muted">Nunca planificado</span>
                    }
                  </td>
                  <td>{{ t.assignee?.fullName || 'Sin responsable' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (lastPage() > 1) {
          <div class="pagination">
            <button class="secondary" [disabled]="page() === 1" (click)="go(page() - 1)">
              Anterior
            </button>
            <span class="muted">Página {{ page() }} de {{ lastPage() }}</span>
            <button class="secondary" [disabled]="page() === lastPage()" (click)="go(page() + 1)">
              Siguiente
            </button>
          </div>
        }
      }
    </section>
    <p class="muted">
      Los tickets se planifican desde el detalle de cada sprint, donde se valida que uno no quede en
      dos sprints a la vez.
    </p>`,
})
export class Backlog implements OnInit {
  private sprintsService = inject(SprintsService);

  STATUS_ES = STATUS_ES;
  PRIORITY_ES = PRIORITY_ES;
  CATEGORY_ES = CATEGORY_ES;
  priorityKeys: TicketPriority[] = ['baja', 'media', 'alta'];
  categoryKeys: TicketCategory[] = ['tarea', 'mejora', 'error'];

  tickets = signal<Ticket[]>([]);
  counts = signal({ pendiente: 0, devuelto: 0 });
  loading = signal(true);
  error = signal('');
  page = signal(1);
  lastPage = signal(1);
  total = signal(0);

  filters: {
    search: string;
    origin: '' | 'pendiente' | 'devuelto';
    priority: TicketPriority | '';
    category: TicketCategory | '';
  } = { search: '', origin: '', priority: '', category: '' };

  ngOnInit() {
    void this.load();
  }

  async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      const result = await this.sprintsService.backlog({
        page: this.page(),
        search: this.filters.search || undefined,
        origin: this.filters.origin || undefined,
        priority: this.filters.priority || undefined,
        category: this.filters.category || undefined,
      });
      this.tickets.set(result.data);
      this.counts.set(result.meta.counts);
      this.total.set(result.meta.total);
      this.lastPage.set(result.meta.lastPage);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }

  reload() {
    this.page.set(1);
    void this.load();
  }

  go(page: number) {
    this.page.set(page);
    void this.load();
  }

  clear() {
    this.filters = { search: '', origin: '', priority: '', category: '' };
    this.reload();
  }
}
