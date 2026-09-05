import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, Team, User, errorMessage } from '../../core/api.service';

@Component({
  selector: 'app-team',
  imports: [FormsModule],
  template: ` <span class="eyebrow">PERSONAS, OBJETIVO Y RESPONSABILIDADES</span>
    <div class="title-row">
      <div>
        <h1 class="page-title">Mi equipo Scrum</h1>
        <p class="page-description">Configura quién construye el producto y para qué trabaja.</p>
      </div>
      @if (isOwner() && team() && !editing()) {
        <button class="secondary" (click)="startEdit()">Editar equipo</button>
      }
    </div>

    @if (error()) {
      <p class="alert error" role="alert">{{ error() }}</p>
    }
    @if (message()) {
      <p class="alert success" role="status">{{ message() }}</p>
    }

    @if (loading()) {
      <section class="card"><p class="empty" role="status">Cargando equipo…</p></section>
    } @else if (!team() || editing()) {
      <section class="card edit-card">
        <h2>{{ team() ? 'Editar propósito del equipo' : 'Crear el equipo Scrum' }}</h2>
        <form #form="ngForm" (ngSubmit)="saveTeam()" class="form-grid">
          <div>
            <label for="teamName">Nombre del equipo</label>
            <input
              id="teamName"
              name="name"
              [(ngModel)]="draft.name"
              required
              minlength="3"
              maxlength="120"
              placeholder="Ej. Equipo uniTask"
            />
          </div>
          <div class="form-wide">
            <label for="teamGoal">Objetivo del producto</label>
            <textarea
              id="teamGoal"
              name="goal"
              [(ngModel)]="draft.goal"
              maxlength="500"
              rows="3"
              placeholder="¿Qué valor entregará este equipo?"
            ></textarea>
          </div>
          <div class="form-actions">
            <button class="primary" [disabled]="form.invalid || busy()">
              {{ busy() ? 'Guardando…' : team() ? 'Guardar cambios' : 'Crear equipo' }}
            </button>
            @if (team()) {
              <button type="button" class="secondary" (click)="editing.set(false)">Cancelar</button>
            }
          </div>
        </form>
      </section>
    } @else {
      <section class="card team-summary">
        <span class="tag gold">EQUIPO ACTIVO</span>
        <h2>{{ team()!.name }}</h2>
        <p>{{ team()!.goal || 'Este equipo todavía no ha definido su objetivo.' }}</p>
      </section>

      @if (isOwner()) {
        <section class="card edit-card">
          <h2>Agregar una persona</h2>
          @if (available().length) {
            <form class="form-grid" #memberForm="ngForm" (ngSubmit)="addMember()">
              <div>
                <label for="newMember">Cuenta activa</label>
                <select id="newMember" name="userId" [(ngModel)]="selectedUserId" required>
                  <option [ngValue]="null" disabled>Selecciona una persona</option>
                  @for (user of available(); track user.id) {
                    <option [ngValue]="user.id">{{ user.fullName }} · {{ user.role.name }}</option>
                  }
                </select>
              </div>
              <div class="form-actions">
                <button class="primary" [disabled]="memberForm.invalid || busy()">
                  Agregar al equipo
                </button>
              </div>
            </form>
          } @else {
            <p class="muted">Todas las cuentas activas ya forman parte del equipo.</p>
          }
        </section>
      }

      <section class="card">
        <h2>Integrantes y roles Scrum</h2>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>PERSONA</th>
                <th>ROL</th>
                <th>RESPONSABILIDAD</th>
                <th>ACCIÓN</th>
              </tr>
            </thead>
            <tbody>
              @for (membership of team()!.memberships; track membership.id) {
                <tr>
                  <td>
                    <div class="person">
                      <span class="avatar">{{ membership.user.fullName.slice(0, 1) }}</span>
                      <div>
                        <strong>{{ membership.user.fullName }}</strong
                        ><small>{{ membership.user.email }}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span class="tag">{{ membership.user.role.name }}</span>
                  </td>
                  <td>{{ responsibility(membership.user.role.slug) }}</td>
                  <td>
                    @if (isOwner() && membership.userId !== api.user()?.id) {
                      <button class="text-button danger" (click)="removeMember(membership.userId)">
                        Retirar
                      </button>
                    } @else {
                      <span class="muted">—</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }`,
})
export class TeamComponent implements OnInit {
  api = inject(ApiService);
  team = signal<Team | null>(null);
  available = signal<User[]>([]);
  loading = signal(true);
  busy = signal(false);
  editing = signal(false);
  error = signal('');
  message = signal('');
  selectedUserId: number | null = null;
  draft = { name: '', goal: '' };

  isOwner = () => this.api.user()?.role.slug === 'product_owner';

  async ngOnInit() {
    await this.load();
  }

  async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      const response = await this.api.get<{ data: Team[] }>('/teams');
      this.team.set(response.data[0] ?? null);
      if (this.team() && this.isOwner()) await this.loadAvailable();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  async loadAvailable() {
    const response = await this.api.get<{ data: User[] }>(
      `/teams/${this.team()!.id}/available-users`,
    );
    this.available.set(response.data);
    this.selectedUserId = null;
  }

  startEdit() {
    this.draft = { name: this.team()!.name, goal: this.team()!.goal ?? '' };
    this.editing.set(true);
  }

  async saveTeam() {
    this.busy.set(true);
    this.error.set('');
    try {
      const current = this.team();
      const response = await this.api.mutate<{ data: Team }>(
        current ? 'PUT' : 'POST',
        current ? `/teams/${current.id}` : '/teams',
        { name: this.draft.name, goal: this.draft.goal || null },
      );
      this.team.set(response.data);
      this.editing.set(false);
      this.message.set(
        current ? 'Equipo actualizado.' : 'Equipo Scrum creado. Ahora agrega integrantes.',
      );
      await this.loadAvailable();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  async addMember() {
    if (!this.selectedUserId) return;
    this.busy.set(true);
    try {
      await this.api.mutate('POST', `/teams/${this.team()!.id}/members`, {
        userId: this.selectedUserId,
      });
      this.message.set('Persona agregada al equipo.');
      await this.load();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  async removeMember(userId: number) {
    this.busy.set(true);
    try {
      await this.api.mutate('DELETE', `/teams/${this.team()!.id}/members/${userId}`);
      this.message.set('Persona retirada del equipo; su cuenta e historial se conservan.');
      await this.load();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  responsibility(role: string) {
    if (role === 'product_owner') return 'Prioriza el producto y acepta valor.';
    if (role === 'scrum_master') return 'Facilita Scrum y elimina impedimentos.';
    return 'Construye, prueba y entrega incrementos.';
  }
}
