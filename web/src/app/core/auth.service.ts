import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'associate' | 'customer';
}

interface AuthResponse {
  message: string;
  user: AuthUser;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly user = signal<AuthUser | null>(null);
  readonly loading = signal(true);

  private initialLoad: Promise<void> | null = null;

  constructor() {
    void this.ensureLoaded();
  }

  ensureLoaded(): Promise<void> {
    if (!this.initialLoad) {
      this.initialLoad = firstValueFrom(
        this.http.get<AuthUser>('/api/v1/me'),
      )
        .then((user) => this.user.set(user))
        .catch(() => this.user.set(null))
        .then(() => {
          this.loading.set(false);
        });
    }

    return this.initialLoad;
  }

  ensureCsrf(): Promise<void> {
    return firstValueFrom(
      this.http.get('/sanctum/csrf-cookie', { responseType: 'text' }),
    ).then(() => undefined);
  }

  async login(email: string, password: string): Promise<AuthUser> {
    await this.ensureCsrf();
    const response = await firstValueFrom(
      this.http.post<AuthResponse>('/api/v1/login', { email, password }),
    );
    this.user.set(response.user);
    this.loading.set(false);
    return response.user;
  }

  async register(name: string, email: string, password: string, confirmation: string): Promise<void> {
    await this.ensureCsrf();
    await firstValueFrom(
      this.http.post('/api/v1/register', {
        name,
        email,
        password,
        password_confirmation: confirmation,
      }),
    );
    await this.login(email, password);
  }

  async logout(): Promise<void> {
    await this.ensureCsrf();
    await firstValueFrom(this.http.post('/api/v1/logout', {}));
    this.user.set(null);
  }
}
