import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, errorMessage } from '../../core/api.service';
@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  template: ` <div class="auth-page">
    <header class="auth-header">
      <a class="brand" routerLink="/login"
        ><span class="brand-icon">u.</span>uniTask<span class="brand-caption"
          >UMG · INGENIERÍA</span
        ></a
      ><span class="quiet">Un espacio para construir juntos</span>
    </header>
    <main class="auth-grid">
      <section class="intro">
        <span class="eyebrow"><span class="tiny-dot"></span> ORGANIZA. COLABORA. AVANZA.</span>
        <h1>
          Las grandes ideas<br />empiezan con<br /><span class="highlight">un buen equipo.</span>
        </h1>
        <p class="intro-copy">
          Tu trabajo, tus compañeros y el siguiente paso.<br />Todo en un espacio pensado para
          aprender haciendo.
        </p>
        <div class="notebook">
          <span class="note-label">NUESTRO PUNTO DE PARTIDA</span>
          <div><span class="check">✓</span> Un objetivo compartido</div>
          <div><span class="check">✓</span> Cada persona, una contribución</div>
          <div><span class="empty-check"></span> Lo que construiremos hoy</div>
          <span class="note-foot">De la idea al siguiente «listo».</span>
        </div>
      </section>
      <section class="auth-card">
        <span class="eyebrow">TU ESPACIO DE TRABAJO</span>
        <h2>
          {{
            mode === 'login'
              ? 'Qué bueno verte.'
              : mode === 'forgot'
                ? 'Volvamos a conectar.'
                : 'Un nuevo comienzo.'
          }}
        </h2>
        <p class="muted">
          {{
            mode === 'login'
              ? 'Inicia sesión para continuar con tu equipo.'
              : mode === 'forgot'
                ? 'Te enviaremos un enlace para recuperar tu acceso.'
                : 'Elige una contraseña de al menos 12 caracteres.'
          }}
        </p>
        @if (error()) {
          <p class="alert error" role="alert">{{ error() }}</p>
        }
        @if (message()) {
          <p class="alert success" role="status">{{ message() }}</p>
        }
        <form #form="ngForm" (ngSubmit)="submit()">
          @if (mode !== 'reset') {
            <label for="email">Correo electrónico</label
            ><input
              id="email"
              name="email"
              type="email"
              [(ngModel)]="email"
              required
              email
              autocomplete="username"
              placeholder="tu.nombre&#64;correo.com"
            />
          }
          @if (mode !== 'forgot') {
            <div class="label-row">
              <label for="password">{{
                mode === 'reset' ? 'Nueva contraseña' : 'Contraseña'
              }}</label>
              @if (mode === 'login') {
                <a routerLink="/forgot-password">¿La olvidaste?</a>
              }
            </div>
            <input
              id="password"
              name="password"
              type="password"
              [(ngModel)]="password"
              required
              [minlength]="mode === 'reset' ? 12 : 1"
              maxlength="128"
              [autocomplete]="mode === 'reset' ? 'new-password' : 'current-password'"
              placeholder="Escribe tu contraseña"
            />
          }
          <button class="primary full" type="submit" [disabled]="form.invalid || busy()">
            {{
              busy()
                ? 'Un momento…'
                : mode === 'login'
                  ? 'Entrar a mi espacio →'
                  : mode === 'forgot'
                    ? 'Enviar enlace de recuperación'
                    : 'Guardar nueva contraseña'
            }}
          </button>
        </form>
        @if (mode !== 'login') {
          <a class="back-link" routerLink="/login">← Volver a iniciar sesión</a>
        }
        <div class="auth-help">
          <span class="shield">◇</span>
          <p>
            Un espacio privado para tu equipo.<br /><span class="muted"
              >¿Necesitas una cuenta? Contacta a tu Product Owner.</span
            >
          </p>
        </div>
      </section>
    </main>
    <footer class="auth-footer">
      <span>Universidad Mariano Gálvez de Guatemala</span
      ><span>DESARROLLO WEB · PROYECTO ACADÉMICO</span>
    </footer>
  </div>`,
})
export class LoginComponent {
  api = inject(ApiService);
  router = inject(Router);
  route = inject(ActivatedRoute);
  mode = this.route.snapshot.data['mode'] as 'login' | 'forgot' | 'reset';
  email = '';
  password = '';
  busy = signal(false);
  error = signal('');
  message = signal('');
  async submit() {
    this.busy.set(true);
    this.error.set('');
    this.message.set('');
    try {
      if (this.mode === 'login') {
        await this.api.login(this.email, this.password);
        await this.router.navigateByUrl('/home');
      } else {
        const result = await this.api.mutate<{ message: string }>(
          'POST',
          this.mode === 'forgot' ? '/auth/forgot-password' : '/auth/reset-password',
          this.mode === 'forgot'
            ? { email: this.email }
            : {
                password: this.password,
                token: this.route.snapshot.queryParamMap.get('token') || '',
              },
        );
        this.message.set(result.message);
        this.password = '';
      }
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
