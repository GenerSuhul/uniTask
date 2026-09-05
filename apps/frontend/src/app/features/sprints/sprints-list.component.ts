import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import type { Sprint, SprintStatus } from '../../core/api.service';
import { SprintsService, SPRINT_STATUS_ES } from './sprints.service';

@Component({
  selector: 'app-sprints-list',
  imports: [FormsModule, RouterLink, DatePipe],
  template: ` <span class="eyebrow">PLANIFICACIÓN DEL EQUIPO</span>
    <div class="title-row">
      <div>
        <h1 class="page-title">Sprints</h1>
        <p class="page-description">
          Planifica ciclos de trabajo, define participantes y da seguimiento al avance.
        </p>
      </div>
      @if (canManage()) {
        <button class="primary" (click)="openCreate()">+ Nuevo sprint</button>
      }
    </div>

    @if (error()) {
      <p class="alert error" role="alert">{{ error() }}</p>
    }
    @if (message()) {
      <p class="alert success" role="status">{{ message() }}</p>
    }

    @if (creating()) {
      <section class="card edit-card">
        <h2>Nuevo sprint</h2>
        <form #form="ngForm" (ngSubmit)="save()" class="form-grid">
          <div>
            <label for="sprintName">Nombre</label>
            <input
              id="sprintName"
              name="name"
              [(ngModel)]="draft.name"
              required
              minlength="3"
              maxlength="120"
              placeholder="Ej. Sprint 1"
            />
          </div>
          <div>
            <label for="sprintStart">Inicio planificado</label>
            <input id="sprintStart" name="start" type="date" [(ngModel)]="draft.plannedStartDate" />
          </div>
          <div>
            <label for="sprintEnd">Fin planificado</label>
            <input id="sprintEnd" name="end" type="date" [(ngModel)]="draft.plannedEndDate" />
          </div>
          <div class="form-wide">
            <label for="sprintGoal">Objetivo del sprint</label>
            <textarea
              id="sprintGoal"
              name="goal"
              [(ngModel)]="draft.goal"
              maxlength="500"
              rows="3"
              placeholder="¿Qué debe lograr el equipo en este ciclo?"
            ></textarea>
          </div>
          <div class="form-actions">
            <button class="primary" [disabled]="form.invalid || busy()">
              {{ busy() ? 'Guardando…' : 'Crear sprint' }}
            </button>
            <button type="button" class="secondary" (click)="creating.set(false)">Cancelar</button>
          </div>
        </form>
        <p class="muted">
          Las fechas de inicio y cierre reales las registra el servidor al cambiar de estado; estas
          son solo la planificación.
        </p>
      </section>
    }

    <section class="card">
      <form class="filter-row" (ngSubmit)="load()">
        <input
          name="search"
          [(ngModel)]="filters.search"
          placeholder="Buscar por nombre u objetivo…"
          aria-label="Buscar sprints"
        />
        <select name="status" [(ngModel)]="filters.status" aria-label="Filtrar por estado">
          <option value="">Estado</option>
          @for (key of statusKeys; track key) {
            <option [value]="key">{{ SPRINT_STATUS_ES[key] }}</option>
          }
        </select>
        <button class="secondary">Filtrar</button>
        <button type="button" class="secondary" (click)="clear()">Limpiar</button>
        <span class="muted">{{ total() }} sprints</span>
      </form>

      @if (loading()) {
        <p class="empty" role="status">Cargando sprints…</p>
      } @else if (!sprints().length) {
        <p class="empty">
          Todavía no hay sprints que coincidan.
          @if (canManage()) {
            Crea el primero para empezar a planificar.
          }
        </p>
      } @else {
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>SPRINT</th>
                <th>ESTADO</th>
                <th>PLANIFICADO</th>
                <th>EQUIPO</th>
                <th>TICKETS</th>
              </tr>
            </thead>
            <tbody>
              @for (s of sprints(); track s.id) {
                <tr>
                  <td>
                    <a class="ticket-link" [routerLink]="['/sprints', s.id]">
                      <strong>{{ s.name }}</strong>
                      <small class="muted">{{ s.goal || 'Sin objetivo definido' }}</small>
                    </a>
                  </td>
                  <td>
                    <span class="tag sprint-{{ s.status }}">{{ SPRINT_STATUS_ES[s.status] }}</span>
                  </td>
                  <td>
                    @if (s.plannedStartDate) {
                      {{ s.plannedStartDate | date: 'dd/MM/yyyy' }} —
                      {{ s.plannedEndDate ? (s.plannedEndDate | date: 'dd/MM/yyyy') : 'sin fin' }}
                    } @else {
                      <span class="muted">Sin fechas</span>
                    }
                  </td>
                  <td>{{ s.meta?.members_count ?? 0 }}</td>
                  <td>{{ s.meta?.tickets_count ?? 0 }}</td>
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
    </section>`,
})
export class SprintsList implements OnInit {
  private sprintsService = inject(SprintsService);
  api = inject(ApiService);

  SPRINT_STATUS_ES = SPRINT_STATUS_ES;
  statusKeys: SprintStatus[] = ['creado', 'en_proceso', 'finalizado'];

  sprints = signal<Sprint[]>([]);
  loading = signal(true);
  busy = signal(false);
  error = signal('');
  message = signal('');
  creating = signal(false);
  page = signal(1);
  lastPage = signal(1);
  total = signal(0);

  filters: { search: string; status: SprintStatus | '' } = { search: '', status: '' };
  draft = { name: '', goal: '', plannedStartDate: '', plannedEndDate: '' };

  canManage() {
    const slug = this.api.user()?.role.slug;
    return slug === 'product_owner' || slug === 'scrum_master';
  }

  ngOnInit() {
    void this.load();
  }

  async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      const result = await this.sprintsService.list({
        page: this.page(),
        search: this.filters.search || undefined,
        status: this.filters.status || undefined,
      });
      this.sprints.set(result.data);
      this.total.set(result.meta.total);
      this.lastPage.set(result.meta.lastPage);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }

  go(page: number) {
    this.page.set(page);
    void this.load();
  }

  clear() {
    this.filters = { search: '', status: '' };
    this.page.set(1);
    void this.load();
  }

  openCreate() {
    this.draft = { name: '', goal: '', plannedStartDate: '', plannedEndDate: '' };
    this.message.set('');
    this.creating.set(true);
  }

  async save() {
    this.busy.set(true);
    this.error.set('');
    try {
      const created = await this.sprintsService.create({
        name: this.draft.name,
        goal: this.draft.goal || null,
        plannedStartDate: this.draft.plannedStartDate || null,
        plannedEndDate: this.draft.plannedEndDate || null,
      });
      this.creating.set(false);
      this.message.set(`Sprint "${created.data.name}" creado. Agrega participantes y tickets.`);
      this.page.set(1);
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
