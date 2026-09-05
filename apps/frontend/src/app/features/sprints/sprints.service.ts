import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../core/api.service';
import type {
  Paginated,
  Sprint,
  SprintMember,
  SprintRole,
  SprintStatus,
  Ticket,
  TicketSprint,
  TicketStatus,
  TicketPriority,
  TicketCategory,
  User,
} from '../../core/api.service';

export const SPRINT_STATUS_ES: Record<SprintStatus, string> = {
  creado: 'Creado',
  en_proceso: 'En proceso',
  finalizado: 'Finalizado',
};
export const SPRINT_ROLE_ES: Record<SprintRole, string> = {
  product_owner: 'Product Owner',
  scrum_master: 'Scrum Master',
  developer: 'Desarrollador',
};
export const LEFT_REASON_ES: Record<string, string> = {
  sprint_closed: 'Cierre del sprint',
  removed: 'Retirado manualmente',
};

export interface BoardColumn {
  status: TicketStatus;
  total: number;
  tickets: Ticket[];
}
export interface SprintSummary {
  sprint: Sprint;
  byStatus: Record<TicketStatus, number>;
  members: SprintMember[];
  wouldReturnToBacklog: number;
}
export interface DashboardData {
  activeSprint: Sprint | null;
  ticketsByStatus: Record<TicketStatus, number>;
  ticketsByPriority: Record<TicketPriority, number>;
  backlog: { pendiente: number; devuelto: number };
  myTickets: { assigned: number; enProceso: number };
  sprints: Record<SprintStatus, number>;
}
export interface BacklogPage extends Paginated<Ticket> {
  meta: Paginated<Ticket>['meta'] & { counts: { pendiente: number; devuelto: number } };
}

function query(options: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(options)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? '?' + qs : '';
}

@Injectable({ providedIn: 'root' })
export class SprintsService {
  private api = inject(ApiService);

  list(options: { page?: number; search?: string; status?: SprintStatus; sort?: string } = {}) {
    return this.api.get<Paginated<Sprint>>('/sprints' + query(options));
  }

  show(id: number) {
    return this.api.get<{ data: Sprint }>('/sprints/' + id);
  }

  create(payload: {
    name: string;
    goal: string | null;
    plannedStartDate: string | null;
    plannedEndDate: string | null;
  }) {
    return this.api.mutate<{ data: Sprint }>('POST', '/sprints', payload);
  }

  update(
    id: number,
    payload: {
      name: string;
      goal: string | null;
      plannedStartDate: string | null;
      plannedEndDate: string | null;
    },
  ) {
    return this.api.mutate<{ data: Sprint }>('PUT', '/sprints/' + id, payload);
  }

  remove(id: number) {
    return this.api.mutate('DELETE', '/sprints/' + id);
  }

  changeStatus(id: number, status: 'en_proceso' | 'finalizado') {
    return this.api.mutate<{
      data: {
        sprint: Sprint;
        returnedTickets: { id: number; title: string; status: TicketStatus }[];
        completedTicketsCount: number;
      };
    }>('PUT', '/sprints/' + id + '/status', { status });
  }

  members(id: number, includePast = false) {
    return this.api.get<{ data: SprintMember[] }>(
      '/sprints/' + id + '/members' + (includePast ? '?includePast=true' : ''),
    );
  }

  availableUsers(id: number) {
    return this.api.get<{ data: User[] }>('/sprints/' + id + '/available-users');
  }

  addMember(id: number, userId: number, sprintRole: SprintRole) {
    return this.api.mutate<{ data: SprintMember }>('POST', '/sprints/' + id + '/members', {
      userId,
      sprintRole,
    });
  }

  updateMember(id: number, userId: number, sprintRole: SprintRole) {
    return this.api.mutate<{ data: SprintMember }>('PUT', '/sprints/' + id + '/members/' + userId, {
      sprintRole,
    });
  }

  removeMember(id: number, userId: number) {
    return this.api.mutate('DELETE', '/sprints/' + id + '/members/' + userId);
  }

  tickets(id: number, options: { page?: number; status?: TicketStatus } = {}) {
    return this.api.get<Paginated<Ticket>>('/sprints/' + id + '/tickets' + query(options));
  }

  attachTickets(id: number, ticketIds: number[]) {
    return this.api.mutate<{ data: TicketSprint[] }>('POST', '/sprints/' + id + '/tickets', {
      ticketIds,
    });
  }

  detachTicket(id: number, ticketId: number) {
    return this.api.mutate('DELETE', '/sprints/' + id + '/tickets/' + ticketId);
  }

  board(id: number) {
    return this.api.get<{ data: { sprint: Sprint; columns: BoardColumn[] } }>(
      '/sprints/' + id + '/board',
    );
  }

  summary(id: number) {
    return this.api.get<{ data: SprintSummary }>('/sprints/' + id + '/summary');
  }

  backlog(
    options: {
      page?: number;
      search?: string;
      origin?: 'pendiente' | 'devuelto';
      priority?: TicketPriority;
      category?: TicketCategory;
      sort?: string;
    } = {},
  ) {
    return this.api.get<BacklogPage>('/backlog' + query(options));
  }

  ticketParticipations(ticketId: number) {
    return this.api.get<{ data: TicketSprint[] }>('/tickets/' + ticketId + '/sprints');
  }

  dashboard(sprintId?: number) {
    return this.api.get<{ data: DashboardData }>('/dashboard' + query({ sprintId }));
  }
}
