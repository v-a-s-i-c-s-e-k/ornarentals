import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { apiErrorMessage } from './core/api.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  readonly auth = inject(AuthService);
  readonly leaving = signal(false);
  readonly logoutError = signal('');
  private readonly router = inject(Router);

  async logout(): Promise<void> {
    this.leaving.set(true);
    this.logoutError.set('');

    try {
      await this.auth.logout();
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.logoutError.set(apiErrorMessage(error));
    } finally {
      this.leaving.set(false);
    }
  }
}
