import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, User, errorMessage } from '../../core/api.service';
@Component({
  selector: 'app-profile',
  imports: [FormsModule],
  template: ` <span class="eyebrow">TU CUENTA, A TU MANERA</span>
    <h1 class="page-title">Mi perfil</h1>
    <p class="page-description">Mantén tus datos al día y tu cuenta protegida.</p>
    @if (error()) {
      <p class="alert error" role="alert">{{ error() }}</p>
    }
    @if (message()) {
      <p class="alert success" role="status">{{ message() }}</p>
    }
    <div class="profile-grid">
      <section class="card profile-card">
        <h2>Información personal</h2>
        <p class="muted">{{ api.user()?.email }} · {{ api.user()?.role?.name }}</p>
        <form #profileForm="ngForm" (ngSubmit)="save()">
          <label for="fullName">Nombre completo</label
          ><input
            id="fullName"
            name="fullName"
            [(ngModel)]="fullName"
            required
            minlength="3"
            maxlength="150"
          /><button class="primary" [disabled]="profileForm.invalid || busy()">
            Guardar cambios
          </button>
        </form>
      </section>
      <section class="card profile-card">
        <h2>Seguridad</h2>
        <p class="muted">Al cambiar la contraseña se cerrarán tus sesiones anteriores.</p>
        <form #passwordForm="ngForm" (ngSubmit)="change()">
          <label for="currentPassword">Contraseña actual</label
          ><input
            id="currentPassword"
            name="currentPassword"
            type="password"
            [(ngModel)]="currentPassword"
            required
            autocomplete="current-password"
          /><label for="password">Nueva contraseña</label
          ><input
            id="password"
            name="password"
            type="password"
            [(ngModel)]="password"
            required
            minlength="12"
            maxlength="128"
            autocomplete="new-password"
          /><small class="muted">Usa al menos 12 caracteres.</small
          ><button class="primary" [disabled]="passwordForm.invalid || busy()">
            Actualizar contraseña
          </button>
        </form>
      </section>
    </div>`,
})
export class ProfileComponent {
  api = inject(ApiService);
  router = inject(Router);
  fullName = this.api.user()?.fullName || '';
  currentPassword = '';
  password = '';
  error = signal('');
  message = signal('');
  busy = signal(false);
  async save() {
    this.busy.set(true);
    this.error.set('');
    try {
      this.api.user.set(
        (await this.api.mutate<{ data: User }>('PUT', '/profile', { fullName: this.fullName }))
          .data,
      );
      this.message.set('Tu perfil se actualizó.');
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
  async change() {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.mutate('POST', '/auth/change-password', {
        currentPassword: this.currentPassword,
        password: this.password,
      });
      this.api.user.set(null);
      await this.router.navigateByUrl('/login');
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
