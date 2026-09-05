import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: ` <span class="eyebrow">TU PUNTO DE PARTIDA</span>
    <h1 class="page-title">
      Hola, {{ api.user()?.fullName?.split(' ')?.[0] }} <span class="wave">✦</span>
    </h1>
    <p class="page-description">Hagamos que hoy cuente. Este es el espacio de tu equipo.</p>
    <section class="welcome-banner">
      <div>
        <span class="tag gold">UN EQUIPO. MUCHAS IDEAS.</span>
        <h2>Todo empieza<br />con el siguiente paso.</h2>
        <p>
          Organiza quiénes forman parte del equipo y mantén<br />tu cuenta lista para lo que viene.
        </p>
        <a routerLink="/profile" class="primary button-link">Revisar mi perfil →</a>
      </div>
      <div class="paper-art" aria-hidden="true">
        <span>mi equipo / uniTask</span><i>01 — Conectar</i><i>02 — Construir</i
        ><i>03 — Compartir</i><b>Hagámoslo juntos.</b>
      </div>
    </section>
    <h2 class="section-title">Tu espacio, organizado</h2>
    <div class="module-grid">
      <a class="module-card actionable" routerLink="/team"
        ><span class="module-icon">♧</span><span class="tag">DISPONIBLE</span>
        <h3>Equipo Scrum</h3>
        <p>Define el objetivo, integrantes y responsabilidades del equipo.</p>
        <strong>Configurar equipo →</strong></a
      >
      @if (api.user()?.role?.slug === 'product_owner') {
        <a class="module-card actionable" routerLink="/users"
          ><span class="module-icon">♧</span><span class="tag">DISPONIBLE</span>
          <h3>Cuentas y roles</h3>
          <p>Crea accesos antes de incorporar personas al equipo Scrum.</p>
          <strong>Abrir directorio →</strong></a
        >
      }
      <a class="module-card actionable" routerLink="/profile"
        ><span class="module-icon">○</span><span class="tag">DISPONIBLE</span>
        <h3>Mi perfil</h3>
        <p>Tu información, tu rol y la seguridad de tu cuenta.</p>
        <strong>Ver mi cuenta →</strong></a
      >
      <a class="module-card actionable" routerLink="/tickets"
        ><span class="module-icon">▤</span><span class="tag">DISPONIBLE · I2</span>
        <h3>Tickets</h3>
        <p>Gestiona el inventario de trabajo del equipo: crea, asigna y da seguimiento.</p>
        <strong>Abrir tickets →</strong></a
      >
      <article class="module-card">
        <span class="module-icon">▤</span><span class="tag pending">EN DESARROLLO · I3</span>
        <h3>Sprints y tablero</h3>
        <p>La planificación de Erik se integrará aquí. Este módulo aún no está disponible.</p>
        <span class="muted">Próxima integración</span>
      </article>
    </div>`,
})
export class HomeComponent {
  api = inject(ApiService);
}
