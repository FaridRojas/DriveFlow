import { OnInit, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Api, home } from './api';
@Component({
  imports: [FormsModule],
  template: ` <main class="login">
    <section class="road">
      <div class="brand">DriveFlow</div>
      <div>
        <p class="eyebrow">Academia de conducción · Bogotá</p>
        <h1>Tu próxima<br />clase empieza aquí.</h1>
      </div>
      <div class="road-lines" aria-hidden="true"></div>
    </section>
    <section class="access">
      <form (ngSubmit)="enter()">
        <p class="eyebrow">Portal de la academia</p>
        <h2>Iniciar sesión</h2>
        <label
          >Correo electrónico<input
            type="email"
            autocomplete="username"
            name="email"
            [(ngModel)]="email"
            required
        /></label>
        <label
          >Contraseña<input
            type="password"
            autocomplete="current-password"
            name="password"
            [(ngModel)]="password"
            required
        /></label>
        @if (error()) {
          <p role="alert">{{ error() }}</p>
        }
        <button [disabled]="busy()">Entrar a DriveFlow →</button>
        <p class="muted" role="status">{{ health() }}</p>
      </form>
    </section>
  </main>`,
})
export class Login implements OnInit {
  api = inject(Api);
  router = inject(Router);
  email = '';
  password = '';
  busy = signal(true);
  error = signal('');
  health = signal('');
  ngOnInit() {
    void this.initialize();
  }
  async initialize() {
    try {
      const r = await fetch('/actuator/health');
      this.health.set(
        (await r.json()).status === 'UP' ? 'Servicio disponible' : 'Servicio sin conexión',
      );
      if (await this.api.renew()) await this.router.navigateByUrl(home(this.api.session()!.role));
    } catch {
      this.health.set('Servicio sin conexión');
    } finally {
      this.busy.set(false);
    }
  }
  async enter() {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await this.api.login(this.email, this.password);
      await this.router.navigateByUrl(home(this.api.session()!.role));
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
}
