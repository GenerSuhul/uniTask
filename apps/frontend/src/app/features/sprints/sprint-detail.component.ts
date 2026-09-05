import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
import type { Sprint, SprintMember, SprintRole, Ticket, User } from '../../core/api.service';
import { SprintsService, SPRINT_STATUS_ES, SPRINT_ROLE_ES } from './sprints.service';
import type { BoardColumn, SprintSummary } from './sprints.service';
import { STATUS_ES, PRIORITY_ES, CATEGORY_ES } from '../tickets/tickets.service';

@Component({
  selector: 'app-sprint-detail',
  imports: [FormsModule, RouterLink, DatePipe],
  template: ` <a class="back-link" routerLink="/sprints">← Volver a sprints</a>

    @if (error()) {
      <p class="alert error" role="alert">{{ error() }}</p>
    }
    @if (message()) {
      <p class="alert success" role="status">{{ message() }}</p>
    }

    @if (loading()) {
      <section class="card"><p class="empty" role="status">Cargando sprint…</p></section>
    } @else if (!sprint()) {
      <section class="card">
        <p class="empty">No encontramos este sprint o no participas en él.</p>
      </section>
    } @else {
      <div class="title-row">
        <div>
          <span class="tag sprint-{{ sprint()!.status }}">{{
            SPRINT_STATUS_ES[sprint()!.status]
          }}</span>
          <h1 class="page-title">{{ sprint()!.name }}</h1>
          <p class="page-description">{{ sprint()!.goal || 'Sin objetivo definido.' }}</p>
        </div>
        @if (canManage()) {
          <div class="detail-actions">
            @if (sprint()!.status === 'creado') {
              <button class="primary" [disabled]="busy()" (click)="start()">Iniciar sprint</button>
            }
            @if (sprint()!.status === 'en_proceso') {
              <button class="primary" [disabled]="busy()" (click)="openClose()">
                Cerrar sprint
              </button>
            }
          </div>
        }
      </div>

      <section class="card detail-meta">
        <div>
          <span class="note-label">PLANIFICADO</span>
          <p>
            @if (sprint()!.plannedStartDate) {
              {{ sprint()!.plannedStartDate | date: 'dd/MM/yyyy' }} —
              {{
                sprint()!.plannedEndDate
                  ? (sprint()!.plannedEndDate | date: 'dd/MM/yyyy')
                  : 'sin fin'
              }}
            } @else {
              <span class="muted">Sin fechas planificadas</span>
            }
          </p>
        </div>
        <div>
          <span class="note-label">INICIO REAL</span>
          <p>
            {{
              sprint()!.startedAt
                ? (sprint()!.startedAt | date: 'dd/MM/yyyy HH:mm')
                : 'Aún no inicia'
            }}
          </p>
        </div>
        <div>
          <span class="note-label">CIERRE REAL</span>
          <p>
            {{ sprint()!.closedAt ? (sprint()!.closedAt | date: 'dd/MM/yyyy HH:mm') : 'Abierto' }}
          </p>
        </div>
      </section>

      @if (closing()) {
        <section class="card confirm-box">
          <h2>Confirmar cierre del sprint</h2>
          @if (summary(); as s) {
            <p>
              Al cerrar, <strong>{{ s.byStatus.finalizado }}</strong> ticket(s) finalizado(s) se
              quedan en este sprint y <strong>{{ s.wouldReturnToBacklog }}</strong> volverán al
              backlog conservando su historial.
            </p>
            <ul class="state-transitions">
              @for (entry of statusEntries(s); track entry[0]) {
                <li>
                  <span class="tag status-{{ entry[0] }}">{{ STATUS_ES[entry[0]] }}</span>
                  {{ entry[1] }}
                </li>
              }
            </ul>
          }
          <p class="muted">Esta acción no se puede deshacer: un sprint cerrado no se reabre.</p>
          <div class="modal-actions">
            <button class="primary" [disabled]="busy()" (click)="close()">
              {{ busy() ? 'Cerrando…' : 'Sí, cerrar el sprint' }}
            </button>
            <button class="secondary" (click)="closing.set(false)">Cancelar</button>
          </div>
        </section>
      }

      <section class="card">
        <h2>Tablero del sprint</h2>
        @if (!board().length) {
          <p class="empty" role="status">Cargando tablero…</p>
        } @else {
          <div class="board-scroll">
            <div class="board">
              @for (column of board(); track column.status) {
                <div class="board-column">
                  <header>
                    <span class="tag status-{{ column.status }}">{{
                      STATUS_ES[column.status]
                    }}</span>
                    <span class="muted">{{ column.total }}</span>
                  </header>
                  @if (!column.tickets.length) {
                    <p class="empty-inline">Sin tickets en esta columna.</p>
                  } @else {
                    @for (ticket of column.tickets; track ticket.id) {
                      <article class="board-card">
                        <a class="ticket-link" [routerLink]="['/tickets', ticket.id]">
                          <strong>#{{ ticket.id }} {{ ticket.title }}</strong>
                        </a>
                        <div class="board-card-meta">
                          <span class="tag priority-{{ ticket.priority }}">{{
                            PRIORITY_ES[ticket.priority]
                          }}</span>
                          <span class="muted">{{ CATEGORY_ES[ticket.category] }}</span>
                        </div>
                        <small class="muted">{{
                          ticket.assignee?.fullName || 'Sin responsable'
                        }}</small>
                        @if (canManage() && sprint()!.status !== 'finalizado') {
                          <button
                            class="text-button"
                            [disabled]="busy()"
                            (click)="detach(ticket)"
                            [attr.aria-label]="'Devolver el ticket ' + ticket.title + ' al backlog'"
                          >
                            Devolver al backlog
                          </button>
                        }
                      </article>
                    }
                  }
                </div>
              }
            </div>
          </div>
          <p class="muted">
            El estado de cada ticket se cambia desde su detalle, para que quede registrado en el
            historial con su comentario.
          </p>
        }
      </section>

      <section class="card">
        <h2>Participantes</h2>
        @if (canManage() && sprint()!.status !== 'finalizado') {
          <form class="form-grid" #memberForm="ngForm" (ngSubmit)="addMember()">
            <div>
              <label for="memberUser">Persona</label>
              <select id="memberUser" name="userId" [(ngModel)]="newMember.userId" required>
                <option [ngValue]="null" disabled>Selecciona una persona</option>
                @for (user of assignable(); track user.id) {
                  <option [ngValue]="user.id">{{ user.fullName }} · {{ user.role.name }}</option>
                }
              </select>
            </div>
            <div>
              <label for="memberRole">Rol en el sprint</label>
              <select id="memberRole" name="sprintRole" [(ngModel)]="newMember.sprintRole" required>
                @for (role of roleKeys; track role) {
                  <option [value]="role">{{ SPRINT_ROLE_ES[role] }}</option>
                }
              </select>
            </div>
            <div class="form-actions">
              <button class="primary" [disabled]="memberForm.invalid || busy()">Agregar</button>
            </div>
          </form>
        }
        @if (!members().length) {
          <p class="empty">Este sprint todavía no tiene participantes.</p>
        } @else {
          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>PERSONA</th>
                  <th>ROL EN EL SPRINT</th>
                  <th>DESDE</th>
                  @if (canManage() && sprint()!.status !== 'finalizado') {
                    <th>ACCIÓN</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (member of members(); track member.id) {
                  <tr>
                    <td>
                      <div class="person">
                        <span class="avatar">{{ member.user?.fullName?.slice(0, 1) }}</span>
                        <div>
                          <strong>{{ member.user?.fullName }}</strong
                          ><small>{{ member.user?.email }}</small>
                        </div>
                      </div>
                    </td>
                    <td>{{ SPRINT_ROLE_ES[member.sprintRole] }}</td>
                    <td>{{ member.joinedAt | date: 'dd/MM/yyyy' }}</td>
                    @if (canManage() && sprint()!.status !== 'finalizado') {
                      <td>
                        <button
                          class="text-button danger"
                          [disabled]="busy()"
                          (click)="removeMember(member)"
                        >
                          Retirar
                        </button>
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      @if (canManage() && sprint()!.status !== 'finalizado') {
        <section class="card">
          <h2>Planificar desde el backlog</h2>
          @if (!backlog().length) {
            <p class="empty">El backlog está vacío: no hay tickets por planificar.</p>
          } @else {
            <p class="muted">
              Selecciona los tickets que entran a este sprint. Si alguno ya pertenece a otro sprint,
              no se mueve ninguno.
            </p>
            <ul class="backlog-picker">
              @for (ticket of backlog(); track ticket.id) {
                <li>
                  <label class="checkbox-row">
                    <input
                      type="checkbox"
                      [checked]="selected().has(ticket.id)"
                      (change)="toggle(ticket.id)"
                    />
                    <span>
                      <strong>#{{ ticket.id }} {{ ticket.title }}</strong>
                      <span class="tag priority-{{ ticket.priority }}">{{
                        PRIORITY_ES[ticket.priority]
                      }}</span>
                      @if (ticket.returnedFromSprintId) {
                        <small class="muted">Devuelto de un sprint anterior</small>
                      }
                    </span>
                  </label>
                </li>
              }
            </ul>
            <div class="form-actions">
              <button class="primary" [disabled]="!selected().size || busy()" (click)="attach()">
                Agregar {{ selected().size }} ticket(s) al sprint
              </button>
            </div>
          }
        </section>
      }
    }`,
})
export class SprintDetail implements OnInit {
  private sprintsService = inject(SprintsService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  api = inject(ApiService);

  SPRINT_STATUS_ES = SPRINT_STATUS_ES;
  SPRINT_ROLE_ES = SPRINT_ROLE_ES;
  STATUS_ES = STATUS_ES;
  PRIORITY_ES = PRIORITY_ES;
  CATEGORY_ES = CATEGORY_ES;
  roleKeys: SprintRole[] = ['product_owner', 'scrum_master', 'developer'];

  sprint = signal<Sprint | null>(null);
  members = signal<SprintMember[]>([]);
  board = signal<BoardColumn[]>([]);
  backlog = signal<Ticket[]>([]);
  assignable = signal<User[]>([]);
  summary = signal<SprintSummary | null>(null);
  selected = signal<Set<number>>(new Set());

  loading = signal(true);
  busy = signal(false);
  closing = signal(false);
  error = signal('');
  message = signal('');

  newMember: { userId: number | null; sprintRole: SprintRole } = {
    userId: null,
    sprintRole: 'developer',
  };

  private get id() {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  canManage() {
    const slug = this.api.user()?.role.slug;
    if (slug === 'product_owner') return true;
    if (slug !== 'scrum_master') return false;
    const me = this.api.user()!.id;
    return this.members().some((m) => m.userId === me && m.sprintRole === 'scrum_master');
  }

  statusEntries(summary: SprintSummary) {
    return Object.entries(summary.byStatus) as [keyof typeof STATUS_ES, number][];
  }

  ngOnInit() {
    void this.load();
  }

  async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      const [sprint, members, board] = await Promise.all([
        this.sprintsService.show(this.id),
        this.sprintsService.members(this.id),
        this.sprintsService.board(this.id),
      ]);
      this.sprint.set(sprint.data);
      this.members.set(members.data);
      this.board.set(board.data.columns);
    } catch (e) {
      this.error.set(errorMessage(e));
      this.sprint.set(null);
      this.loading.set(false);
      return;
    }

    // Datos auxiliares de la planificación. Su fallo no debe tumbar el detalle
    // ni hacer creer que el sprint no existe: la vista sigue siendo utilizable
    // sin el selector de participantes o sin la lista del backlog.
    try {
      if (this.canManage() && this.sprint()!.status !== 'finalizado') {
        await Promise.all([this.loadBacklog(), this.loadAssignable()]);
      }
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }

  private async loadBacklog() {
    const result = await this.sprintsService.backlog({ sort: 'priority_desc' });
    this.backlog.set(result.data);
    this.selected.set(new Set());
  }

  private async loadAssignable() {
    // No se usa /users: es exclusivo del Product Owner y un Scrum Master también
    // compone el equipo de su sprint. El backend ya excluye a quien participa.
    const result = await this.sprintsService.availableUsers(this.id);
    this.assignable.set(result.data);
  }

  toggle(ticketId: number) {
    const next = new Set(this.selected());
    if (next.has(ticketId)) next.delete(ticketId);
    else next.add(ticketId);
    this.selected.set(next);
  }

  private async run(action: () => Promise<void>, success: string) {
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    try {
      await action();
      this.message.set(success);
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }

  attach() {
    const ids = [...this.selected()];
    return this.run(
      () => this.sprintsService.attachTickets(this.id, ids).then(() => undefined),
      `${ids.length} ticket(s) agregados al sprint.`,
    );
  }

  detach(ticket: Ticket) {
    return this.run(
      () => this.sprintsService.detachTicket(this.id, ticket.id).then(() => undefined),
      `"${ticket.title}" volvió al backlog conservando su historial.`,
    );
  }

  addMember() {
    if (!this.newMember.userId) return;
    const { userId, sprintRole } = this.newMember;
    return this.run(async () => {
      await this.sprintsService.addMember(this.id, userId, sprintRole);
      this.newMember = { userId: null, sprintRole: 'developer' };
    }, 'Participante agregado al sprint.');
  }

  removeMember(member: SprintMember) {
    return this.run(
      () => this.sprintsService.removeMember(this.id, member.userId).then(() => undefined),
      `${member.user?.fullName ?? 'La persona'} salió del sprint.`,
    );
  }

  start() {
    return this.run(
      () => this.sprintsService.changeStatus(this.id, 'en_proceso').then(() => undefined),
      'Sprint iniciado. La fecha de inicio la registró el servidor.',
    );
  }

  async openClose() {
    this.error.set('');
    try {
      const result = await this.sprintsService.summary(this.id);
      this.summary.set(result.data);
      this.closing.set(true);
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }

  async close() {
    this.busy.set(true);
    this.error.set('');
    try {
      const result = await this.sprintsService.changeStatus(this.id, 'finalizado');
      this.closing.set(false);
      const returned = result.data.returnedTickets.length;
      this.message.set(
        `Sprint cerrado: ${result.data.completedTicketsCount} finalizado(s) y ${returned} devuelto(s) al backlog.`,
      );
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
