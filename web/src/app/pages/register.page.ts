import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { apiErrorMessage } from '../core/api.service';

@Component({
  selector: 'app-register-page',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="container auth-page">
      <section class="auth-card">
        <span class="eyebrow">Csatlakozz hozzánk</span>
        <h1>Új ügyfélfiók</h1>
        <p class="muted">Regisztrálj, hogy egyszerűen bérelhess dísznövényeket.</p>

        <form (ngSubmit)="submit()" #registerForm="ngForm">
          <label class="field">
            <span>Teljes név</span>
            <input name="name" [(ngModel)]="name" required maxlength="255" autocomplete="name"
              placeholder="Teljes neved" />
          </label>
          <label class="field">
            <span>E-mail-cím</span>
            <input type="email" name="email" [(ngModel)]="email" required email autocomplete="email"
              placeholder="pelda@email.hu" />
          </label>
          <label class="field">
            <span>Jelszó (legalább 8 karakter)</span>
            <input type="password" name="password" [(ngModel)]="password" required minlength="8"
              autocomplete="new-password" />
          </label>
          <label class="field">
            <span>Jelszó újra</span>
            <input type="password" name="password_confirmation" [(ngModel)]="confirmation" required
              autocomplete="new-password" />
          </label>

          @if (error()) {
            <div class="alert alert-error" role="alert">{{ error() }}</div>
          }

          <button type="submit" class="button button-primary button-full"
            [disabled]="loading() || !registerForm.valid">
            {{ loading() ? 'Fiók létrehozása…' : 'Regisztráció' }}
          </button>
        </form>

        <p class="auth-switch">Már van fiókod? <a routerLink="/login">Jelentkezz be!</a></p>
      </section>
    </div>
  `,
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly loading = signal(false);
  readonly error = signal('');
  name = '';
  email = '';
  password = '';
  confirmation = '';

  async submit(): Promise<void> {
    if (this.loading()) return;
    if (this.password !== this.confirmation) {
      this.error.set('A két jelszó nem egyezik.');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.register(this.name, this.email, this.password, this.confirmation);
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
