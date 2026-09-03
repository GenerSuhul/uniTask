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
