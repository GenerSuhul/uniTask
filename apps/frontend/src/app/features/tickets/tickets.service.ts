import { Injectable, inject } from '@angular/core';
import { ApiService } from '../../core/api.service';
import type {
  Ticket,
  TicketCategory,
  TicketComment,
  TicketHistory,
  TicketPriority,
  TicketStatus,
  User,
} from '../../core/api.service';

export const CATEGORY_ES: Record<TicketCategory, string> = {
  tarea: 'Tarea',
  mejora: 'Mejora',
  error: 'Error',
};
export const PRIORITY_ES: Record<TicketPriority, string> = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
};
export const STATUS_ES: Record<TicketStatus, string> = {
  por_hacer: 'Por hacer',
  en_proceso: 'En proceso',
  rechazado: 'Rechazado',
  finalizado: 'Finalizado',
};
/**
 * Transiciones que el servidor acepta, en `TICKET_TRANSITIONS` del backend.
 * Aquí solo sirven para no ofrecer un destino que sería rechazado; la
 * validación real la hace la API, que responde 422 si no corresponde.
 */
export const ALLOWED_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  por_hacer: ['en_proceso', 'rechazado'],
  en_proceso: ['finalizado', 'rechazado', 'por_hacer'],
  rechazado: ['por_hacer', 'en_proceso'],
  finalizado: ['por_hacer'],
};

export const FIELD_ES: Record<string, string> = {
  status: 'Estado',
  priority: 'Prioridad',
  category: 'Categoría',
  title: 'Título',
  description: 'Descripción',
  assignee: 'Responsable',
  created: 'Creación',
  comment: 'Comentario',
};

export type TicketListOptions = {
  page?: number;
  search?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  assigneeId?: number;
  sort?: string;
};

@Injectable({ providedIn: 'root' })
export class TicketsService {
  private api = inject(ApiService);

  list(options: TicketListOptions = {}) {
    const params = new URLSearchParams();
    if (options.page) params.set('page', String(options.page));
    if (options.search) params.set('search', options.search);
    if (options.status) params.set('status', options.status);
    if (options.priority) params.set('priority', options.priority);
    if (options.category) params.set('category', options.category);
    if (options.assigneeId) params.set('assigneeId', String(options.assigneeId));
    if (options.sort) params.set('sort', options.sort);
    const qs = params.toString();
    return this.api.get<{
      data: Ticket[];
      meta: { total: number; currentPage: number; lastPage: number };
    }>('/tickets' + (qs ? '?' + qs : ''));
  }

  show(id: number) {
    return this.api.get<{ data: Ticket }>('/tickets/' + id);
  }

  create(payload: {
    title: string;
    description: string | null;
    category: TicketCategory;
    priority: TicketPriority;
    assigneeId: number | null;
  }) {
    return this.api.mutate<{ data: Ticket }>('POST', '/tickets', payload);
  }

  update(id: number, payload: Partial<Ticket>) {
    return this.api.mutate<{ data: Ticket }>('PUT', '/tickets/' + id, payload);
  }

  changeStatus(id: number, status: TicketStatus, comment?: string) {
    return this.api.mutate<{ data: Ticket }>('POST', '/tickets/' + id + '/status', {
      status,
      comment,
    });
  }

  assign(id: number, assigneeId: number | null) {
    return this.api.mutate<{ data: Ticket }>('PUT', '/tickets/' + id + '/assignee', { assigneeId });
  }

  remove(id: number) {
    return this.api.mutate('DELETE', '/tickets/' + id);
  }

  comments(ticketId: number) {
    return this.api.get<{ data: TicketComment[] }>('/tickets/' + ticketId + '/comments');
  }

  addComment(ticketId: number, content: string) {
    return this.api.mutate<{ data: TicketComment }>('POST', '/tickets/' + ticketId + '/comments', {
      content,
    });
  }
}
