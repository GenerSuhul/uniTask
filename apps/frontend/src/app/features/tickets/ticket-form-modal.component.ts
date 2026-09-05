import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewChild,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TicketsService, CATEGORY_ES, PRIORITY_ES } from './tickets.service';
import { errorMessage } from '../../core/api.service';
import type { Ticket, TicketCategory, TicketPriority, User } from '../../core/api.service';

export type TicketModalMode = 'create' | 'edit' | 'assign';

@Component({
  selector: 'app-ticket-form-modal',
  imports: [FormsModule],
  template: ` <div class="modal-overlay" (click)="close()">
    <div
      class="modal"
      role="dialog"
      aria-modal="true"
      [attr.aria-label]="dialogTitle"
      (click)="$event.stopPropagation()"
    >
      <div class="modal-head">
        <h2>{{ dialogTitle }}</h2>
        <button class="text-button" type="button" (click)="close()" aria-label="Cerrar">✕</button>
      </div>
      <form #form="ngForm" (ngSubmit)="save()">
        @if (mode === 'assign') {
          <label for="assigneeId">Responsable</label>
          <select
            #initialControl
            id="assigneeId"
            name="assigneeId"
            [(ngModel)]="draft.assigneeId"
          >
            <option [ngValue]="null">Sin asignar</option>
            @for (u of users; track u.id) {
              <option [ngValue]="u.id">{{ u.fullName }}</option>
            }
          </select>
          <p class="muted modal-hint">El responsable recibirá una notificación por correo.</p>
        } @else {
          <label for="ticketTitle">Título</label>
          <input
            #initialControl
            id="ticketTitle"
            name="title"
            [(ngModel)]="draft.title"
            required
            minlength="3"
            maxlength="200"
            placeholder="Describe el trabajo en una frase"
          />
          <label for="ticketCategory">Categoría</label>
          <select id="ticketCategory" name="category" [(ngModel)]="draft.category" required>
            @for (key of categories; track key) {
              <option [value]="key">{{ CATEGORY_ES[key] }}</option>
            }
          </select>
          <label for="ticketPriority">Prioridad</label>
          <select id="ticketPriority" name="priority" [(ngModel)]="draft.priority" required>
            @for (key of priorities; track key) {
              <option [value]="key">{{ PRIORITY_ES[key] }}</option>
            }
          </select>
          <label for="ticketDescription">Descripción</label>
          <textarea
            id="ticketDescription"
            name="description"
            [(ngModel)]="draft.description"
            rows="4"
            maxlength="4000"
          ></textarea>
          @if (users.length) {
            <label for="ticketAssignee">Responsable</label>
            <select id="ticketAssignee" name="assigneeId" [(ngModel)]="draft.assigneeId">
              <option [ngValue]="null">Sin asignar</option>
              @for (u of users; track u.id) {
                <option [ngValue]="u.id">{{ u.fullName }}</option>
              }
            </select>
          }
        }
        @if (error) {
          <p class="alert error" role="alert">{{ error }}</p>
        }
        <div class="modal-actions">
          <button class="secondary" type="button" (click)="close()">Cancelar</button>
          <button class="primary" [disabled]="form.invalid || busy">
            {{ busy ? 'Guardando…' : actionLabel }}
          </button>
        </div>
      </form>
    </div>
  </div>`,
})
export class TicketFormModal implements AfterViewInit {
  @Input() mode: TicketModalMode = 'create';
  @Input() ticket: Ticket | null = null;
  @Input() users: User[] = [];
  @Output() saved = new EventEmitter<Ticket>();
  @Output() closeRequest = new EventEmitter<void>();
  @ViewChild('initialControl') initialControl?: ElementRef<HTMLElement>;

  private service = inject(TicketsService);
  protected readonly CATEGORY_ES = CATEGORY_ES;
  protected readonly PRIORITY_ES = PRIORITY_ES;
  protected readonly categories: TicketCategory[] = ['tarea', 'mejora', 'error'];
  protected readonly priorities: TicketPriority[] = ['baja', 'media', 'alta'];

  draft = {
    title: '',
    description: '' as string | null,
    category: 'tarea' as TicketCategory,
    priority: 'media' as TicketPriority,
    assigneeId: null as number | null,
  };
  busy = false;
  error = '';

  get dialogTitle() {
    return this.mode === 'create'
      ? 'Crear ticket'
      : this.mode === 'assign'
        ? 'Asignar ticket'
        : 'Editar ticket';
  }
  get actionLabel() {
    return this.mode === 'assign' ? 'Asignar' : 'Guardar ticket';
  }

  ngOnInit() {
    if (this.ticket) {
      this.draft = {
        title: this.ticket.title,
        description: this.ticket.description ?? '',
        category: this.ticket.category,
        priority: this.ticket.priority,
        assigneeId: this.ticket.assigneeId,
      };
    }
  }

  ngAfterViewInit() {
    this.initialControl?.nativeElement.focus();
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (!this.busy) this.close();
  }

  close() {
    this.closeRequest.emit();
  }

  async save() {
    this.busy = true;
    this.error = '';
    try {
      let result: { data: Ticket };
      if (this.mode === 'assign' && this.ticket) {
        result = await this.service.assign(this.ticket.id, this.draft.assigneeId);
      } else if (this.mode === 'edit' && this.ticket) {
        result = await this.service.update(this.ticket.id, {
          title: this.draft.title,
          description: this.draft.description || null,
          category: this.draft.category,
          priority: this.draft.priority,
          assigneeId: this.draft.assigneeId,
        });
      } else {
        result = await this.service.create({
          title: this.draft.title,
          description: this.draft.description || null,
          category: this.draft.category,
          priority: this.draft.priority,
          assigneeId: this.draft.assigneeId,
        });
      }
      this.saved.emit(result.data);
    } catch (e) {
      this.error = errorMessage(e);
    } finally {
      this.busy = false;
    }
  }
}
