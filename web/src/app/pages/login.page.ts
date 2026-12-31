import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { apiErrorMessage } from '../core/api.service';

@Component({
  selector: 'app-login-page',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="container auth-page">
      <section class="auth-card">
        <span class="eyebrow">Üdv újra!</span>
        <h1>Bejelentkezés</h1>
        <p class="muted">Lépj be a fiókodba, és intézd a növénybérléseidet.</p>

        <form (ngSubmit)="submit()" #loginForm="ngForm">
          <label class="field">
            <span>E-mail-cím</span>
            <input type="email" name="email" [(ngModel)]="email" required email autocomplete="email"
              placeholder="pelda@email.hu" />
          </label>
          <label class="field">
            <span>Jelszó</span>
            <input type="password" name="password" [(ngModel)]="password" required autocomplete="current-password"
              placeholder="••••••••" />
          </label>

          @if (error()) {
            <div class="alert alert-error" role="alert">{{ error() }}</div>
          }

          <button type="submit" class="button button-primary button-full"
            [disabled]="loading() || !loginForm.valid">
            {{ loading() ? 'Bejelentkezés…' : 'Belépés' }}
          </button>
        </form>

        <p class="auth-switch">Még nincs fiókod? <a routerLink="/register">Regisztrálj!</a></p>
      </section>
    </div>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly loading = signal(false);
  readonly error = signal('');
  email = '';
  password = '';

  async submit(): Promise<void> {
    if (this.loading()) return;
    this.error.set('');
    this.loading.set(true);
    try {
      const user = await this.auth.login(this.email, this.password);
      const redirect = this.route.snapshot.queryParamMap.get('redirect');
      const safeRedirect = redirect?.startsWith('/') && !redirect.startsWith('//')
        ? redirect
        : '/';

      let destination = safeRedirect;
      if (user.role === 'admin') {
        destination = safeRedirect.startsWith('/admin/') || safeRedirect.startsWith('/staff/')
          ? safeRedirect : '/admin/plants';
      } else if (user.role === 'associate') {
        destination = safeRedirect.startsWith('/staff/')
          ? safeRedirect : '/staff/rentals';
      } else if (safeRedirect.startsWith('/admin/') || safeRedirect.startsWith('/staff/')) {
        destination = '/';
      }

      await this.router.navigateByUrl(destination);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
