import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, User, Role, errorMessage } from '../../core/api.service';
@Component({
  selector: 'app-users',
  imports: [FormsModule],
  template: ` <span class="eyebrow">UN EQUIPO, DIFERENTES TALENTOS</span>
    <div class="title-row">
      <div>
        <h1 class="page-title">Personas y roles</h1>
        <p class="page-description">Las personas que hacen posible el siguiente paso.</p>
      </div>
      <button class="primary" (click)="create()">+ Agregar persona</button>
    </div>
    @if (error()) {
      <p class="alert error" role="alert">{{ error() }}</p>
    }
    @if (message()) {
      <p class="alert success" role="status">{{ message() }}</p>
    }
    @if (editing()) {
      <section class="card edit-card">
        <h2>{{ editId ? 'Editar persona' : 'Una nueva persona en el equipo' }}</h2>
        <form #form="ngForm" (ngSubmit)="save()" class="form-grid">
          <div>
            <label for="fullName">Nombre completo</label
            ><input
              id="fullName"
              name="fullName"
              [(ngModel)]="draft.fullName"
              required
              minlength="3"
              maxlength="150"
            />
          </div>
          <div>
            <label for="userEmail">Correo electrónico</label
            ><input
              id="userEmail"
              name="email"
              type="email"
              [(ngModel)]="draft.email"
              required
              email
              maxlength="254"
            />
          </div>
          <div>
            <label for="role">Rol</label
            ><select id="role" name="roleId" [(ngModel)]="draft.roleId" required>
              @for (role of roles(); track role.id) {
                <option [ngValue]="role.id">{{ role.name }}</option>
              }
            </select>
          </div>
          @if (!editId) {
            <div>
              <label for="newPassword">Contraseña inicial (12+ caracteres)</label
              ><input
                id="newPassword"
                type="password"
                name="password"
                [(ngModel)]="draft.password"
                required
                minlength="12"
                maxlength="128"
                autocomplete="new-password"
              />
            </div>
          }
          @if (editId) {
            <label class="checkbox-row"
              ><input type="checkbox" name="active" [(ngModel)]="draft.active" /> Cuenta
              activa</label
            >
          }
          <div class="form-actions">
            <button class="primary" [disabled]="form.invalid || busy()">
              {{ busy() ? 'Guardando…' : 'Guardar persona' }}</button
            ><button type="button" class="secondary" (click)="editing.set(false)">Cancelar</button>
          </div>
        </form>
      </section>
    }
    <section class="card">
      <form class="search-row" (ngSubmit)="load(1)">
        <label class="sr-only" for="search">Buscar personas</label
        ><input
          id="search"
          name="search"
          [(ngModel)]="search"
          placeholder="Buscar por nombre o correo…"
        /><button class="secondary">Buscar</button><span class="muted">{{ total() }} personas</span>
      </form>
      @if (loading()) {
        <p class="empty" role="status">Cargando equipo…</p>
      } @else {
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>PERSONA</th>
                <th>ROL</th>
                <th>ESTADO</th>
                <th>ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              @for (user of users(); track user.id) {
                <tr>
                  <td>
                    <div class="person">
                      <span class="avatar">{{ user.fullName.slice(0, 1) }}</span>
                      <div>
                        <strong>{{ user.fullName }}</strong
                        ><small>{{ user.email }}</small>
                      </div>
                    </div>
                  </td>
                  <td>{{ user.role.name }}</td>
                  <td>
                    <span class="tag" [class.pending]="!user.active">{{
                      user.active ? 'Activa' : 'Inactiva'
                    }}</span>
                  </td>
                  <td>
                    <button
                      class="text-button"
                      (click)="edit(user)"
                      [attr.aria-label]="'Editar ' + user.fullName"
                    >
                      Editar
                    </button>
                    @if (user.active && user.id !== api.user()?.id) {
                      <button
                        class="text-button danger"
                        (click)="confirmId.set(user.id)"
                        [attr.aria-label]="'Desactivar ' + user.fullName"
                      >
                        Desactivar
                      </button>
                    }
                    @if (confirmId() === user.id) {
                      <div class="confirm-box">
                        <span>¿Desactivar acceso?</span
                        ><button class="danger" [disabled]="busy()" (click)="remove(user)">
                          Sí, desactivar</button
                        ><button (click)="confirmId.set(null)">Cancelar</button>
                      </div>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="4" class="empty">No hay personas que coincidan con la búsqueda.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="pagination">
          <span class="muted">Página {{ page() }} de {{ lastPage() }}</span
          ><button class="secondary" [disabled]="page() <= 1" (click)="load(page() - 1)">
            Anterior</button
          ><button class="secondary" [disabled]="page() >= lastPage()" (click)="load(page() + 1)">
            Siguiente
          </button>
        </div>
      }
    </section>`,
})
export class UsersComponent implements OnInit {
  api = inject(ApiService);
  users = signal<User[]>([]);
  roles = signal<Role[]>([]);
  total = signal(0);
  page = signal(1);
  lastPage = signal(1);
  loading = signal(false);
  busy = signal(false);
  error = signal('');
  message = signal('');
  editing = signal(false);
  confirmId = signal<number | null>(null);
  search = '';
  editId: number | null = null;
  draft = { fullName: '', email: '', password: '', roleId: 3, active: true };
  async ngOnInit() {
    try {
      this.roles.set((await this.api.get<{ data: Role[] }>('/roles')).data);
    } catch (e) {
      this.error.set(errorMessage(e));
    }
    await this.load();
  }
  async load(page = 1) {
    this.loading.set(true);
    this.error.set('');
    try {
      const r = await this.api.get<{
        data: User[];
        meta: { total: number; currentPage: number; lastPage: number };
      }>(
        '/users?page=' +
          page +
          (this.search.trim() ? '&search=' + encodeURIComponent(this.search.trim()) : ''),
      );
      this.users.set(r.data);
      this.total.set(r.meta.total);
      this.page.set(r.meta.currentPage);
      this.lastPage.set(Math.max(1, r.meta.lastPage));
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  create() {
    this.editId = null;
    this.draft = {
      fullName: '',
      email: '',
      password: '',
      roleId: this.roles().find((r) => r.slug === 'developer')?.id || 3,
      active: true,
    };
    this.editing.set(true);
    this.error.set('');
  }
  edit(u: User) {
    this.editId = u.id;
    this.draft = {
      fullName: u.fullName,
      email: u.email,
      password: '',
      roleId: u.roleId,
      active: !!u.active,
    };
    this.editing.set(true);
    this.error.set('');
  }
  async save() {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.mutate(
        this.editId ? 'PUT' : 'POST',
        '/users' + (this.editId ? '/' + this.editId : ''),
        this.draft,
      );
      this.editing.set(false);
      this.message.set('Persona guardada correctamente.');
      await this.load();
      if (this.editId === this.api.user()?.id) await this.api.restore();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
  async remove(user: User) {
    this.busy.set(true);
    try {
      await this.api.mutate('DELETE', '/users/' + user.id);
      this.confirmId.set(null);
      this.message.set('Acceso desactivado. El historial se conserva.');
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
