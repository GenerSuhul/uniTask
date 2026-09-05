import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TicketsService, STATUS_ES, CATEGORY_ES, PRIORITY_ES } from './tickets.service';
import { ApiService, errorMessage } from '../../core/api.service';
import { TicketFormModal } from './ticket-form-modal.component';
import { TicketComments } from './ticket-comments.component';
import { TicketHistoryComponent } from './ticket-history.component';
import { TicketSprintTrace } from '../sprints/ticket-sprint-trace.component';
import { SprintsService } from '../sprints/sprints.service';
import type { TicketSprint } from '../../core/api.service';
import type {
  Ticket,
  TicketComment,
  TicketHistory,
  TicketStatus,
  User,
} from '../../core/api.service';

const ALLOWED: Record<TicketStatus, TicketStatus[]> = {
  por_hacer: ['en_proceso', 'rechazado'],
  en_proceso: ['finalizado', 'rechazado', 'por_hacer'],
  rechazado: ['por_hacer', 'en_proceso'],
  finalizado: ['por_hacer'],
};

@Component({
  selector: 'app-ticket-detail',
  imports: [
    FormsModule,
    RouterLink,
    TicketFormModal,
    TicketComments,
    TicketHistoryComponent,
    TicketSprintTrace,
  ],
  template: ` @if (loading()) {
      <p class="empty" role="status">Cargando ticket…</p>
    } @else if (!ticket()) {
      <p class="empty">No encontramos el ticket solicitado.</p>
      <a routerLink="/tickets" class="primary button-link">← Volver a tickets</a>
    } @else {
      <a routerLink="/tickets" class="back-to-list">← Volver a tickets</a>
      <div class="title-row">
        <div>
          <span class="eyebrow">TICKET #{{ ticket()?.id }}</span>
          <h1 class="page-title">{{ ticket()?.title }}</h1>
          <p class="page-description">
            {{ categoryLabel(ticket()!.category) }} · Prioridad
            {{ priorityLabel(ticket()!.priority) }}
          </p>
        </div>
        <div class="detail-actions">
          @if (canAssign()) {
            <button class="secondary" (click)="openAssign()">Asignar</button>
          }
          @if (canContribute()) {
            <button class="primary" (click)="openEdit()">Editar</button>
          }
          @if (canAssign() && !confirmArchive()) {
            <button class="text-button danger" (click)="confirmArchive.set(true)">Archivar</button>
          }
        </div>
      </div>
      @if (error()) {
        <p class="alert error" role="alert">{{ error() }}</p>
      }
      @if (message()) {
        <p class="alert success" role="status">{{ message() }}</p>
      }
      @if (confirmArchive()) {
        <div
          class="alert error confirm-box"
          role="alertdialog"
          aria-label="Confirmar archivo del ticket"
        >
          <span>El ticket dejará de aparecer, pero su historial se conservará.</span>
          <button class="danger" [disabled]="archiving()" (click)="archive()">
            {{ archiving() ? 'Archivando…' : 'Sí, archivar' }}
          </button>
          <button class="secondary" (click)="confirmArchive.set(false)">Cancelar</button>
        </div>
      }
      <section class="card detail-card">
        <div class="detail-meta">
          <div>
            <span class="muted">Estado</span>
            <span class="tag status-{{ ticket()?.status }}">{{
              statusLabel(ticket()!.status)
            }}</span>
          </div>
          <div>
            <span class="muted">Responsable</span>
            <strong>{{ ticket()?.assignee?.fullName || 'Sin asignar' }}</strong>
          </div>
          <div>
            <span class="muted">Creado por</span>
            <strong>{{ ticket()?.creator?.fullName }}</strong>
          </div>
          <div>
            <span class="muted">Creado el</span>
            <strong>{{ formatDate(ticket()?.createdAt) }}</strong>
          </div>
        </div>
        @if (ticket()?.description) {
          <p class="ticket-description">{{ ticket()?.description }}</p>
        }
      </section>
      @if (canContribute()) {
        <section class="card detail-card">
          <h2>Cambiar estado</h2>
          <div class="state-transitions">
            @for (next of allowedNext(); track next) {
              <button class="secondary" (click)="changeStatus(next)">
                Pasar a {{ STATUS_ES[next] }}
              </button>
            }
            @if (!allowedNext()!.length) {
              <span class="muted">No hay más transiciones disponibles para este estado.</span>
            }
          </div>
          <label for="statusComment">Comentario del cambio (opcional)</label>
          <textarea
            id="statusComment"
            [(ngModel)]="statusComment"
            rows="2"
            maxlength="2000"
          ></textarea>
        </section>
      }
      <app-ticket-comments
        [ticketId]="ticket()!.id"
        [comments]="comments()"
        [canComment]="canContribute()"
        (added)="onCommentAdded($event)"
      />
      <app-ticket-sprint-trace [participations]="participations()" />
      <app-ticket-history [history]="histories()" />
      @if (modal()) {
        <app-ticket-form-modal
          [mode]="modal()!.mode"
          [ticket]="modal()!.ticket"
          [users]="users()"
          (saved)="onSaved($event)"
          (closeRequest)="modal.set(null)"
        />
      }
    }`,
})
export class TicketDetail {
  api = inject(ApiService);
  route = inject(ActivatedRoute);
  router = inject(Router);
  service = inject(TicketsService);
  sprintsService = inject(SprintsService);
  protected readonly STATUS_ES = STATUS_ES;
  protected readonly CATEGORY_ES = CATEGORY_ES;
  protected readonly PRIORITY_ES = PRIORITY_ES;

  ticket = signal<Ticket | null>(null);
  comments = signal<TicketComment[]>([]);
  histories = signal<TicketHistory[]>([]);
  participations = signal<TicketSprint[]>([]);
  users = signal<User[]>([]);
  loading = signal(true);
  error = signal('');
  message = signal('');
  confirmArchive = signal(false);
  archiving = signal(false);
  statusComment = '';
  modal = signal<{ mode: 'create' | 'edit' | 'assign'; ticket: Ticket | null } | null>(null);

  async ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    try {
      const role = this.api.user()?.role?.slug;
      if (role === 'product_owner' || role === 'scrum_master') {
        this.users.set((await this.api.get<{ data: User[] }>('/tickets/assignable-users')).data);
      }
      const r = await this.service.show(id);
      this.ticket.set(r.data);
      this.comments.set(r.data.comments ?? []);
      this.histories.set(r.data.histories ?? []);
      this.participations.set((await this.sprintsService.ticketParticipations(id)).data);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }

  allowedNext() {
    const t = this.ticket();
    return t && this.canContribute() ? (ALLOWED[t.status] ?? []) : [];
  }

  canAssign() {
    const role = this.api.user()?.role?.slug;
    return role === 'product_owner' || role === 'scrum_master';
  }

  canContribute() {
    const ticket = this.ticket();
    const user = this.api.user();
    if (!ticket || !user) return false;
    if (['product_owner', 'scrum_master'].includes(user.role.slug)) return true;
    return ticket.creatorId === user.id || ticket.assigneeId === user.id;
  }

  openAssign() {
    this.modal.set({ mode: 'assign', ticket: this.ticket() });
  }
  openEdit() {
    this.modal.set({ mode: 'edit', ticket: this.ticket() });
  }

  formatDate(iso?: string) {
    return iso ? new Date(iso).toLocaleString('es-GT') : '';
  }

  categoryLabel(v: string) {
    return CATEGORY_ES[v as keyof typeof CATEGORY_ES] || v;
  }
  priorityLabel(v: string) {
    return PRIORITY_ES[v as keyof typeof PRIORITY_ES] || v;
  }
  statusLabel(v: string) {
    return STATUS_ES[v as keyof typeof STATUS_ES] || v;
  }

  async changeStatus(status: TicketStatus) {
    const t = this.ticket();
    if (!t) return;
    try {
      this.error.set('');
      await this.service
        .changeStatus(t.id, status, this.statusComment || undefined)
        .then(() => this.service.show(t.id))
        .then((r) => {
          this.ticket.set(r.data);
          this.histories.set(r.data.histories ?? []);
          this.comments.set(r.data.comments ?? []);
        });
      this.statusComment = '';
      this.message.set('Estado actualizado y registrado en el historial.');
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }

  async onCommentAdded(c: TicketComment) {
    this.comments.set([...this.comments(), c]);
    const current = this.ticket();
    if (current) {
      const refreshed = await this.service.show(current.id);
      this.histories.set(refreshed.data.histories ?? []);
    }
  }

  async archive() {
    const current = this.ticket();
    if (!current) return;
    this.archiving.set(true);
    this.error.set('');
    try {
      await this.service.remove(current.id);
      await this.router.navigateByUrl('/tickets');
    } catch (e) {
      this.error.set(errorMessage(e));
      this.confirmArchive.set(false);
    } finally {
      this.archiving.set(false);
    }
  }

  async onSaved(t: Ticket) {
    this.modal.set(null);
    this.message.set('Ticket guardado.');
    const r = await this.service.show(t.id);
    this.ticket.set(r.data);
    this.comments.set(r.data.comments ?? []);
    this.histories.set(r.data.histories ?? []);
  }
}
