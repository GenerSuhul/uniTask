import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import type { TicketPriority, TicketStatus } from '../../core/api.service';
import { SprintsService, SPRINT_STATUS_ES } from '../sprints/sprints.service';
import type { DashboardData } from '../sprints/sprints.service';
import { STATUS_ES, PRIORITY_ES } from '../tickets/tickets.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  template: ` <span class="eyebrow">EL ESTADO DEL TRABAJO</span>
    <div class="title-row">
      <div>
        <h1 class="page-title">Resumen</h1>
        <p class="page-description">
          Todas las cifras las calcula el servidor sobre los sprints que puedes ver.
        </p>
      </div>
    </div>

    @if (error()) {
      <p class="alert error" role="alert">{{ error() }}</p>
    }

    @if (loading()) {
      <section class="card"><p class="empty" role="status">Cargando resumen…</p></section>
    } @else if (data(); as d) {
      <section class="card">
        @if (d.activeSprint) {
          <span class="tag sprint-{{ d.activeSprint.status }}">{{
            SPRINT_STATUS_ES[d.activeSprint.status]
          }}</span>
          <h2>{{ d.activeSprint.name }}</h2>
          <p>{{ d.activeSprint.goal || 'Sin objetivo definido.' }}</p>
          <a class="button-link" [routerLink]="['/sprints', d.activeSprint.id]">
            Ver el tablero del sprint →
          </a>
        } @else {
          <h2>No tienes un sprint en proceso</h2>
          <p class="muted">
            Las cifras de estado corresponden al backlog. Cuando inicie un sprint del que formes
            parte, aparecerá aquí.
          </p>
          <a class="button-link" routerLink="/sprints">Ir a sprints →</a>
        }
      </section>

      <div class="module-grid">
        <section class="card module-card">
          <span class="note-label">TICKETS POR ESTADO</span>
          @for (entry of statusEntries(d); track entry[0]) {
            <div class="metric-row">
              <span class="tag status-{{ entry[0] }}">{{ STATUS_ES[entry[0]] }}</span>
              <strong>{{ entry[1] }}</strong>
            </div>
          }
        </section>

        <section class="card module-card">
          <span class="note-label">TICKETS POR PRIORIDAD</span>
          @for (entry of priorityEntries(d); track entry[0]) {
            <div class="metric-row">
              <span class="tag priority-{{ entry[0] }}">{{ PRIORITY_ES[entry[0]] }}</span>
              <strong>{{ entry[1] }}</strong>
            </div>
          }
        </section>

        <section class="card module-card">
          <span class="note-label">BACKLOG</span>
          <div class="metric-row">
            <span>Nunca planificados</span>
            <strong>{{ d.backlog.pendiente }}</strong>
          </div>
          <div class="metric-row">
            <span>Devueltos de un sprint</span>
            <strong>{{ d.backlog.devuelto }}</strong>
          </div>
          <a class="button-link" routerLink="/backlog">Ver el backlog →</a>
        </section>

        <section class="card module-card">
          <span class="note-label">MI TRABAJO</span>
          <div class="metric-row">
            <span>Tickets asignados</span>
            <strong>{{ d.myTickets.assigned }}</strong>
          </div>
          <div class="metric-row">
            <span>En proceso</span>
            <strong>{{ d.myTickets.enProceso }}</strong>
          </div>
          <a class="button-link" routerLink="/tickets">Ver mis tickets →</a>
        </section>

        <section class="card module-card">
          <span class="note-label">SPRINTS</span>
          @for (entry of sprintEntries(d); track entry[0]) {
            <div class="metric-row">
              <span class="tag sprint-{{ entry[0] }}">{{ SPRINT_STATUS_ES[entry[0]] }}</span>
              <strong>{{ entry[1] }}</strong>
            </div>
          }
        </section>
      </div>
    }`,
})
export class Dashboard implements OnInit {
  private sprintsService = inject(SprintsService);
  api = inject(ApiService);

  SPRINT_STATUS_ES = SPRINT_STATUS_ES;
  STATUS_ES = STATUS_ES;
  PRIORITY_ES = PRIORITY_ES;

  data = signal<DashboardData | null>(null);
  loading = signal(true);
  error = signal('');

  statusEntries(d: DashboardData) {
    return Object.entries(d.ticketsByStatus) as [TicketStatus, number][];
  }
  priorityEntries(d: DashboardData) {
    return Object.entries(d.ticketsByPriority) as [TicketPriority, number][];
  }
  sprintEntries(d: DashboardData) {
    return Object.entries(d.sprints) as [keyof typeof SPRINT_STATUS_ES, number][];
  }

  ngOnInit() {
    void this.load();
  }

  async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      const result = await this.sprintsService.dashboard();
      this.data.set(result.data);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
}
