import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
export interface Role {
  id: number;
  slug: string;
  name: string;
}
export interface User {
  id: number;
  fullName: string;
  email: string;
  active: boolean;
  roleId: number;
  role: Role;
}
export interface TeamMembership {
  id: number;
  teamId: number;
  userId: number;
  user: User;
}
export interface Team {
  id: number;
  name: string;
  goal: string | null;
  createdBy: number;
  creator?: User;
  memberships: TeamMembership[];
}
export type SprintStatus = 'creado' | 'en_proceso' | 'finalizado';
export type SprintRole = 'product_owner' | 'scrum_master' | 'developer';
export type LeftReason = 'sprint_closed' | 'removed';
export interface Sprint {
  id: number;
  name: string;
  goal: string | null;
  status: SprintStatus;
  plannedStartDate: string | null;
  plannedEndDate: string | null;
  startedAt: string | null;
  closedAt: string | null;
  createdBy: number;
  createdAt: string;
  updatedAt: string | null;
  creator?: User;
  memberships?: SprintMember[];
  meta?: { members_count?: number; tickets_count?: number };
}
export interface SprintMember {
  id: number;
  sprintId: number;
  userId: number;
  sprintRole: SprintRole;
  joinedAt: string;
  leftAt: string | null;
  leftReason: LeftReason | null;
  user?: User;
  assignedTickets?: number;
}
export interface TicketSprint {
  id: number;
  ticketId: number;
  sprintId: number;
  joinedAt: string;
  leftAt: string | null;
  leftReason: LeftReason | null;
  statusAtExit: TicketStatus | null;
  sprint?: Sprint;
}
export interface AppNotification {
  id: number;
  userId: number;
  ticketId: number | null;
  type: 'ticket_assigned' | 'ticket_status' | 'ticket_updated' | 'sprint_event';
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}
export type TicketCategory = 'tarea' | 'mejora' | 'error';
export type TicketPriority = 'baja' | 'media' | 'alta';
export type TicketStatus = 'por_hacer' | 'en_proceso' | 'rechazado' | 'finalizado';
export interface Ticket {
  id: number;
  title: string;
  description: string | null;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  creatorId: number;
  assigneeId: number | null;
  sprintId: number | null;
  returnedFromSprintId: number | null;
  createdAt: string;
  updatedAt: string | null;
  archivedAt: string | null;
  creator?: User;
  assignee?: User | null;
  comments?: TicketComment[];
  histories?: TicketHistory[];
  sprint?: Sprint | null;
  returnedFromSprint?: Sprint | null;
}
export interface Paginated<T> {
  data: T[];
  meta: { total: number; currentPage: number; lastPage: number; perPage: number };
}
export interface TicketComment {
  id: number;
  ticketId: number;
  userId: number;
  content: string;
  createdAt: string;
  user?: User;
}
export interface TicketHistory {
  id: number;
  ticketId: number;
  userId: number;
  field: string;
  oldValue: string | null;
  newValue: string | null;
  comment: string | null;
  createdAt: string;
  user?: User;
}
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  user = signal<User | null>(null);
  get<T>(path: string) {
    return firstValueFrom(this.http.get<T>('/api/v1' + path));
  }
  async mutate<T>(method: string, path: string, body?: unknown) {
    await this.get('/auth/csrf');
    return firstValueFrom(this.http.request<T>(method, '/api/v1' + path, { body }));
  }
  async restore() {
    try {
      this.user.set((await this.get<{ data: User }>('/auth/me')).data);
    } catch {
      this.user.set(null);
    }
    return !!this.user();
  }
  async login(email: string, password: string) {
    this.user.set(
      (await this.mutate<{ data: User }>('POST', '/auth/login', { email, password })).data,
    );
  }
  async logout() {
    await this.mutate('POST', '/auth/logout');
    this.user.set(null);
  }
}
export function errorMessage(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0 || e.status === 504)
      return 'No podemos conectar con el servidor. Intenta nuevamente.';
    const fields = e.error?.error?.fields;
    if (Array.isArray(fields) && fields.length)
      return (
        'Revisa los campos del formulario: ' +
        fields.map((f: { field: string }) => f.field).join(', ')
      );
    return e.error?.error?.message || 'No se pudo completar la solicitud.';
  }
  return 'No se pudo completar la solicitud.';
}
