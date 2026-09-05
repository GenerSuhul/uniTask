import { Component, Input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import type { TicketSprint } from '../../core/api.service';
import { SPRINT_STATUS_ES, LEFT_REASON_ES } from './sprints.service';
import { STATUS_ES } from '../tickets/tickets.service';

/**
 * Recorrido del ticket por los sprints. Es la evidencia de trazabilidad de UT-22:
 * un ticket que volvió al backlog conserva aquí su paso anterior, con la fecha y el
 * motivo de salida. Nunca se borra una participación.
 */
@Component({
  selector: 'app-ticket-sprint-trace',
  imports: [DatePipe, RouterLink],
  template: ` <section class="card">
    <h2>Recorrido por sprints</h2>
    @if (!participations.length) {
      <p class="empty">
        Este ticket todavía no ha participado en ningún sprint. Está en el backlog.
      </p>
    } @else {
      <ul class="sprint-trace">
        @for (p of participations; track p.id) {
          <li [class.active]="!p.leftAt">
            <div class="label-row">
              @if (p.sprint) {
                <a class="ticket-link" [routerLink]="['/sprints', p.sprintId]">
                  <strong>{{ p.sprint.name }}</strong>
                </a>
                <span class="tag sprint-{{ p.sprint.status }}">{{
                  SPRINT_STATUS_ES[p.sprint.status]
                }}</span>
              } @else {
                <strong>Sprint #{{ p.sprintId }}</strong>
              }
              @if (!p.leftAt) {
                <span class="tag gold">Participación activa</span>
              }
            </div>
            <p class="muted">
              Entró el {{ p.joinedAt | date: 'dd/MM/yyyy HH:mm' }}
              @if (p.leftAt) {
                · salió el {{ p.leftAt | date: 'dd/MM/yyyy HH:mm' }}
                @if (p.leftReason) {
                  ({{ LEFT_REASON_ES[p.leftReason] }})
                }
                @if (p.statusAtExit) {
                  · estaba en {{ STATUS_ES[p.statusAtExit] }}
                }
              }
            </p>
          </li>
        }
      </ul>
    }
  </section>`,
})
export class TicketSprintTrace {
  @Input({ required: true }) participations: TicketSprint[] = [];
  protected readonly SPRINT_STATUS_ES = SPRINT_STATUS_ES;
  protected readonly LEFT_REASON_ES = LEFT_REASON_ES;
  protected readonly STATUS_ES = STATUS_ES;
}
