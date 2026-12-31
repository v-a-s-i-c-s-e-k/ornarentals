import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AdminUser, ApiService, apiErrorMessage } from '../core/api.service';

@Component({
  selector: 'app-admin-users-page',
  imports: [FormsModule],
  template: `
    <div class="container inner-page">
      <div class="admin-heading">
        <div>
          <span class="eyebrow">Adminisztráció</span>
          <h1>Felhasználók és munkatársak</h1>
          <p class="muted">Felhasználók áttekintése és új munkatársi fiók létrehozása.</p>
        </div>
      </div>

      @if (error()) {
        <div class="alert alert-error" role="alert">{{ error() }}</div>
      }
      @if (success()) {
        <div class="alert alert-success" role="status">{{ success() }}</div>
      }

      <div class="admin-layout">
        <section class="admin-card" aria-labelledby="associate-form-title">
          <h2 id="associate-form-title">Új munkatárs felvétele</h2>
          <p class="muted">Itt csak új <strong>munkatársi</strong> fiók hozható létre. Meglévő ügyfelet nem alakítunk munkatárssá.</p>
          <form (ngSubmit)="createAssociate()" #associateForm="ngForm">
            <label class="field">
              <span>Teljes név</span>
              <input name="name" [(ngModel)]="name" required maxlength="255" autocomplete="off" />
            </label>
            <label class="field">
              <span>E-mail-cím</span>
              <input type="email" name="email" [(ngModel)]="email" required email maxlength="255" autocomplete="off" />
            </label>
            <label class="field">
              <span>Jelszó (legalább 8 karakter)</span>
              <input type="password" name="password" [(ngModel)]="password" required minlength="8" autocomplete="new-password" />
            </label>
            <label class="field">
              <span>Jelszó megerősítése</span>
              <input type="password" name="confirmation" [(ngModel)]="confirmation" required autocomplete="new-password" />
            </label>
            <button type="submit" class="button button-primary button-full"
              [disabled]="saving() || !associateForm.valid">
              {{ saving() ? 'Fiók létrehozása…' : 'Munkatárs létrehozása' }}
            </button>
          </form>
        </section>

        <section class="admin-card admin-list-card" aria-labelledby="user-list-title">
          <div class="admin-list-heading">
            <h2 id="user-list-title">Felhasználói fiókok</h2>
            <span class="result-count">{{ filtered().length }} felhasználó</span>
          </div>
          <label class="field">
            <span>Keresés</span>
            <input #query type="search" placeholder="Név vagy e-mail-cím" (input)="search.set(query.value)" />
          </label>
          @if (loading()) {
            <div class="info-state">Felhasználók betöltése…</div>
          } @else if (!filtered().length) {
            <div class="info-state">Nincs a keresésnek megfelelő felhasználó.</div>
          } @else {
            <div class="admin-entry-list">
              @for (user of filtered(); track user.id) {
                <div class="admin-user-row">
                  <div class="admin-user-avatar" aria-hidden="true">{{ user.name.slice(0, 1).toLocaleUpperCase('hu') }}</div>
                  <div class="admin-user-info">
                    <h3>{{ user.name }}</h3>
                    <p class="admin-meta">{{ user.email }}</p>
                  </div>
                  <span class="status-pill" [class.status-approved]="user.role === 'admin'"
                    [class.status-active]="user.role === 'associate'">
                    {{ roleName(user.role) }}
                  </span>
                </div>
              }
            </div>
          }
        </section>
      </div>
      <p class="helper-text">A felhasználók szerepköre ezen a felületen nem módosítható. Új ügyfelek a nyilvános regisztrációt használják.</p>
    </div>
  `,
})
export class AdminUsersPage {
  private readonly api = inject(ApiService);
  readonly users = signal<AdminUser[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly search = signal('');
  readonly filtered = computed(() => {
    const query = this.search().trim().toLocaleLowerCase('hu');
    return this.users().filter((user) => !query ||
      user.name.toLocaleLowerCase('hu').includes(query) ||
      user.email.toLocaleLowerCase('hu').includes(query));
  });

  name = '';
  email = '';
  password = '';
  confirmation = '';

  constructor() {
    void this.load();
  }

  roleName(role: string): string {
    return ({ admin: 'Adminisztrátor', associate: 'Munkatárs', customer: 'Ügyfél' } as Record<string, string>)[role] ?? role;
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.users.set(await firstValueFrom(this.api.getAdminUsers()));
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  async createAssociate(): Promise<void> {
    if (this.saving()) return;
    if (this.password !== this.confirmation) {
      this.error.set('A két jelszó nem egyezik.');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    this.success.set('');
    try {
      const result = await firstValueFrom(this.api.createAssociate({
        name: this.name.trim(),
        email: this.email.trim(),
        password: this.password,
        password_confirmation: this.confirmation,
      }));
      this.name = '';
      this.email = '';
      this.password = '';
      this.confirmation = '';
      await this.load();
      this.success.set(`A munkatársi fiók elkészült: ${result.user.name}.`);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
