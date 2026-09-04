import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TicketsService } from './tickets.service';
import { errorMessage } from '../../core/api.service';
import type { TicketComment } from '../../core/api.service';

@Component({
  selector: 'app-ticket-comments',
  imports: [FormsModule],
  template: ` <section class="card detail-card">
    <h2>Comentarios</h2>
    @if (error) {
      <p class="alert error" role="alert">{{ error }}</p>
    }
    @if (canComment) {
      <form #cform="ngForm" (ngSubmit)="add()" class="comment-form">
        <label for="newComment">Agregar un comentario</label>
        <textarea
          id="newComment"
          name="content"
          [(ngModel)]="content"
          rows="2"
          required
          maxlength="4000"
        ></textarea>
        <button class="primary" [disabled]="cform.invalid || busy">Comentar</button>
      </form>
    } @else {
      <p class="muted modal-hint">
        Puedes consultar la conversación, pero solo el responsable, creador, PO o Scrum Master puede
        comentar.
      </p>
    }
    <div class="comment-list">
      @for (c of comments; track c.id) {
        <div class="comment">
          <span class="avatar">{{ (c.user?.fullName || '?').slice(0, 1) }}</span>
          <div>
            <strong>{{ c.user?.fullName }}</strong>
            <span class="muted">{{ formatDate(c.createdAt) }}</span>
            <p>{{ c.content }}</p>
          </div>
        </div>
      } @empty {
        <p class="muted empty-inline">Aún no hay comentarios en este ticket.</p>
      }
    </div>
  </section>`,
})
export class TicketComments {
  @Input() ticketId!: number;
  @Input() comments: TicketComment[] = [];
  @Input() canComment = false;
  @Output() added = new EventEmitter<TicketComment>();

  private service = inject(TicketsService);
  content = '';
  busy = false;
  error = '';

  formatDate(iso: string) {
    return iso ? new Date(iso).toLocaleString('es-GT') : '';
  }

  async add() {
    if (!this.content.trim()) return;
    this.busy = true;
    this.error = '';
    try {
      const result = await this.service.addComment(this.ticketId, this.content.trim());
      this.content = '';
      this.added.emit(result.data);
    } catch (e) {
      this.error = errorMessage(e);
    } finally {
      this.busy = false;
    }
  }
}
