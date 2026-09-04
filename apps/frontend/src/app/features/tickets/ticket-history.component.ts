import { Component, Input } from '@angular/core';
import { FIELD_ES, STATUS_ES, PRIORITY_ES, CATEGORY_ES } from './tickets.service';
import type { TicketHistory } from '../../core/api.service';

@Component({
  selector: 'app-ticket-history',
  template: ` <section class="card detail-card">
    <h2>Historial</h2>
    @if (history.length) {
      <ol class="history-list">
        @for (h of history; track h.id) {
          <li class="history-item">
            <div class="history-timeline">
              <span class="tag">{{ FIELD_ES[h.field] || h.field }}</span>
              <span class="muted">
                {{ h.user?.fullName }} · {{ formatDate(h.createdAt) }}
              </span>
            </div>
            <div class="history-body">
              @if (h.field === 'created') {
                <p>Ticket creado.</p>
              } @else if (h.field === 'comment') {
                <p class="muted">Nuevo comentario.</p>
              } @else {
                <p>
                  {{ displayValue(h.field, h.oldValue) || '—' }}
                  <span aria-hidden="true">→</span>
                  {{ displayValue(h.field, h.newValue) || '—' }}
                </p>
              }
              @if (h.comment) {
                <blockquote class="history-comment">{{ h.comment }}</blockquote>
              }
            </div>
          </li>
        }
      </ol>
    } @else {
      <p class="muted empty-inline">Este ticket aún no tiene historial.</p>
    }
  </section>`,
})
export class TicketHistoryComponent {
  @Input() history: TicketHistory[] = [];

  protected readonly FIELD_ES = FIELD_ES;
  protected readonly STATUS_ES = STATUS_ES;
  protected readonly PRIORITY_ES = PRIORITY_ES;
  protected readonly CATEGORY_ES = CATEGORY_ES;

  formatDate(iso: string) {
    return iso ? new Date(iso).toLocaleString('es-GT') : '';
  }

  displayValue(field: string, value: string | null) {
    if (value == null) return '';
    if (field === 'status') return STATUS_ES[value as keyof typeof STATUS_ES] || value;
    if (field === 'priority') return PRIORITY_ES[value as keyof typeof PRIORITY_ES] || value;
    if (field === 'category') return CATEGORY_ES[value as keyof typeof CATEGORY_ES] || value;
    return value;
  }
}
