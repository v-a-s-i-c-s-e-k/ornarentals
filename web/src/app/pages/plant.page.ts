import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  ApiService, Plant, PlantAvailability, apiErrorMessage, formatPrice,
} from '../core/api.service';
import { AuthService } from '../core/auth.service';

function localDate(daysFromToday = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

@Component({
  selector: 'app-plant-page',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="container inner-page">
      <a routerLink="/" class="back-link">← Vissza a növényekhez</a>

      @if (loading()) {
        <div class="info-state">Adatlap betöltése…</div>
      } @else if (error() && !plant()) {
        <div class="alert alert-error" role="alert">{{ error() }}</div>
      } @else if (plant(); as item) {
        <div class="detail-layout">
          <div class="detail-main">
            <div class="detail-image">
              @if (item.image_url) {
                <img [src]="item.image_url" [alt]="item.name" />
              } @else {
                <span aria-hidden="true">🪴</span>
              }
            </div>
            <span class="eyebrow">{{ item.category?.name || 'Dísznövény' }}</span>
            <h1>{{ item.name }}</h1>
            <p class="detail-description">{{ item.description || 'Nagyméretű trópusi növény dekoratív kaspóval együtt.' }}</p>
            <div class="detail-facts">
              <div><span>Napi bérleti díj</span><strong>{{ formatPrice(item.daily_price) }}</strong></div>
              <div><span>Teljes készlet</span><strong>{{ item.stock_quantity }} db</strong></div>
              <div><span>Bérlés része</span><strong>Növény + kaspó</strong></div>
            </div>
          </div>

          <aside class="booking-panel" aria-labelledby="booking-heading">
            <span class="eyebrow">Foglalás</span>
            <h2 id="booking-heading">Tervezd meg a bérlést</h2>
            <p class="muted">Válaszd ki az időszakot és a mennyiséget. A nagy kaspót is a növénnyel együtt biztosítjuk.</p>

            <form (ngSubmit)="book()" #bookingForm="ngForm">
              <div class="form-row">
                <label class="field">
                  <span>Kezdőnap</span>
                  <input type="date" name="start_date" [(ngModel)]="startDate"
                    [min]="today" (ngModelChange)="loadAvailability()" required />
                </label>
                <label class="field">
                  <span>Visszaadás napja</span>
                  <input type="date" name="end_date" [(ngModel)]="endDate"
                    [min]="startDate || today" (ngModelChange)="loadAvailability()" required />
                </label>
              </div>
              <label class="field">
                <span>Mennyiség (db)</span>
                <input type="number" name="quantity" [(ngModel)]="quantity"
                  [min]="1" [max]="item.stock_quantity" required />
              </label>
              <label class="field">
                <span>Megjegyzés (nem kötelező)</span>
                <textarea name="notes" [(ngModel)]="notes" rows="3" maxlength="1000"
                  placeholder="Például: a rendezvényhelyszínünk magas belterű…"></textarea>
              </label>

              @if (checkingAvailability()) {
                <p class="availability-message">Szabad készlet ellenőrzése…</p>
              } @else if (availability(); as available) {
                <p class="availability-message" [class.unavailable]="available.available_quantity < quantity">
                  Szabad készlet: <strong>{{ available.available_quantity }} db</strong>
                </p>
              }
              @if (availabilityError()) {
                <div class="alert alert-error" role="alert">{{ availabilityError() }}</div>
              }

              <div class="booking-total">
                <span>Becsült bérleti díj</span>
                <strong>{{ formatPrice(estimatedTotal) }}</strong>
              </div>
              <p class="helper-text">{{ rentalDays }} nap × {{ quantity }} db × napi ár. A visszaadás napja nem fizetendő. A kiszállítás és visszaszállítás díja nem része ennek az összegnek; a helyszínt és az időpontokat külön egyeztetjük.</p>

              @if (bookingError()) {
                <div class="alert alert-error" role="alert">{{ bookingError() }}</div>
              }

              <button class="button button-primary button-full" type="submit"
                [disabled]="submitting() || !bookingForm.valid || rentalDays < 1 || checkingAvailability() ||
                  !availability() || availability()!.available_quantity < quantity">
                {{ submitting() ? 'Foglalás folyamatban…' : 'Bérlési igény leadása' }}
              </button>
              @if (!auth.user()) {
                <p class="helper-text text-center">A foglaláshoz <a routerLink="/login" [queryParams]="{ redirect: '/plants/' + item.id }">jelentkezz be</a>.</p>
              } @else if (auth.user()?.role !== 'customer') {
                <p class="helper-text text-center">Foglalást csak ügyfélfiókkal lehet leadni.</p>
              }
            </form>
          </aside>
        </div>
      }
    </div>
  `,
})
export class PlantPage {
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly formatPrice = formatPrice;

  readonly plant = signal<Plant | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly availability = signal<PlantAvailability | null>(null);
  readonly availabilityError = signal('');
  readonly checkingAvailability = signal(false);
  readonly bookingError = signal('');
  readonly submitting = signal(false);
  readonly today = localDate();

  startDate = localDate(1);
  endDate = localDate(3);
  quantity = 1;
  notes = '';
  private availabilityRequest = 0;

  get rentalDays(): number {
    if (!this.startDate || !this.endDate) return 0;
    const start = Date.parse(`${this.startDate}T00:00:00Z`);
    const end = Date.parse(`${this.endDate}T00:00:00Z`);
    return Math.max(0, Math.round((end - start) / 86_400_000));
  }

  get estimatedTotal(): number {
    return this.rentalDays * Math.max(0, this.quantity || 0) * Number(this.plant()?.daily_price ?? 0);
  }

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isSafeInteger(id) || id < 1) {
      this.error.set('Érvénytelen növényazonosító.');
      this.loading.set(false);
      return;
    }

    this.api.getPlant(id).subscribe({
      next: (plant) => {
        this.plant.set(plant);
        this.loading.set(false);
        this.loadAvailability();
      },
      error: (error) => {
        this.error.set(apiErrorMessage(error));
        this.loading.set(false);
      },
    });
  }

  loadAvailability(): void {
    const item = this.plant();
    const requestId = ++this.availabilityRequest;
    this.availability.set(null);
    this.availabilityError.set('');

    if (!item || !this.startDate || this.startDate < this.today || this.rentalDays < 1) {
      this.checkingAvailability.set(false);
      return;
    }

    this.checkingAvailability.set(true);
    this.api.getAvailability(item.id, this.startDate, this.endDate).subscribe({
      next: (result) => {
        if (requestId !== this.availabilityRequest) return;
        this.availability.set(result);
        this.checkingAvailability.set(false);
      },
      error: (error) => {
        if (requestId !== this.availabilityRequest) return;
        this.availabilityError.set(apiErrorMessage(error));
        this.checkingAvailability.set(false);
      },
    });
  }

  async book(): Promise<void> {
    const item = this.plant();
    if (!item || this.submitting()) return;

    await this.auth.ensureLoaded();
    if (!this.auth.user()) {
      await this.router.navigate(['/login'], { queryParams: { redirect: `/plants/${item.id}` } });
      return;
    }
    if (this.auth.user()?.role !== 'customer') {
      this.bookingError.set('Foglalást csak ügyfélfiókkal lehet leadni.');
      return;
    }
    if (this.rentalDays < 1 || this.quantity < 1 || !Number.isInteger(this.quantity) ||
        !this.availability() || this.availability()!.available_quantity < this.quantity) {
      this.bookingError.set('Ellenőrizd az időpontokat és a szabad készletet.');
      return;
    }

    this.bookingError.set('');
    this.submitting.set(true);
    try {
      await firstValueFrom(this.api.createRental({
        plant_id: item.id,
        start_date: this.startDate,
        end_date: this.endDate,
        quantity: this.quantity,
        notes: this.notes,
      }));
      await this.router.navigate(['/rentals'], { queryParams: { created: '1' } });
    } catch (error) {
      this.bookingError.set(apiErrorMessage(error));
      this.loadAvailability();
    } finally {
      this.submitting.set(false);
    }
  }
}
