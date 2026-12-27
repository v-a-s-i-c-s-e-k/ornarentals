import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService, Rental, apiErrorMessage, formatPrice } from '../core/api.service';

function displayDate(value: string): string {
  return new Date(value).toLocaleDateString('hu-HU', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
}

@Component({
  selector: 'app-rentals-page',
  imports: [RouterLink],
  template: `
    <div class="container inner-page">
      <div class="section-heading">
        <div>
          <span class="eyebrow">Saját fiók</span>
          <h1>Bérléseim</h1>
          <p class="muted">Itt láthatod a korábbi és folyamatban lévő bérléseidet.</p>
        </div>
        <a class="button button-secondary" routerLink="/">+ Új foglalás</a>
      </div>

      @if (created()) {
        <div class="alert alert-success" role="status">A bérlési igényed sikeresen beérkezett. Jóváhagyás után válik véglegessé.</div>
      }
      @if (error()) {
        <div class="alert alert-error" role="alert">{{ error() }}</div>
      }
      @if (loading()) {
        <div class="info-state">Bérlések betöltése…</div>
      } @else if (rentals().length === 0) {
        <div class="info-state empty-rentals">
          <span aria-hidden="true">🪴</span>
          <h2>Még nincs bérlésed</h2>
          <p>Kezdd a növények között, és találd meg a kedvenced!</p>
          <a class="button button-primary" routerLink="/">Növények megtekintése</a>
        </div>
      } @else {
        <div class="rental-list">
          @for (rental of rentals(); track rental.id) {
            <article class="rental-card">
              <div class="rental-head">
                <div>
                  <span class="eyebrow">#{{ rental.id }} bérlés</span>
                  <h2>{{ displayDate(rental.start_date) }} – {{ displayDate(rental.end_date) }}</h2>
                </div>
                <span class="status-pill" [class]="'status-pill status-' + rental.status">
                  {{ statusLabel(rental.status) }}
                </span>
              </div>

              <div class="rental-items">
                @for (item of rental.rental_items; track item.id) {
                  <div class="rental-item">
                    <span class="item-leaf" aria-hidden="true">🌱</span>
                    <div class="rental-item-name">
                      <strong>{{ item.plant?.name || 'Növény' }}</strong>
                      <span>{{ item.quantity }} db · {{ formatPrice(item.daily_price_at_booking) }} / nap</span>
                    </div>
                  </div>
                }
              </div>
              @if (rental.notes) {
                <p class="rental-note">Megjegyzés: {{ rental.notes }}</p>
              }
              <div class="rental-bottom">
                <div>
                  <span class="muted">Teljes bérleti díj</span>
                  <strong class="rental-price">{{ formatPrice(rental.total_price) }}</strong>
                </div>
                @if (canCancel(rental)) {
                  <button type="button" class="button button-outline-danger"
                    [disabled]="cancellingId() === rental.id" (click)="cancel(rental)">
                    {{ cancellingId() === rental.id ? 'Lemondás…' : 'Bérlés lemondása' }}
                  </button>
                }
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class RentalsPage {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  readonly rentals = signal<Rental[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly created = signal(this.route.snapshot.queryParamMap.get('created') === '1');
  readonly cancellingId = signal<number | null>(null);
  readonly formatPrice = formatPrice;
  readonly displayDate = displayDate;

  constructor() {
    this.reload();
  }

  reload(): void {
    this.api.getRentals().subscribe({
      next: (rentals) => {
        this.rentals.set(rentals);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(apiErrorMessage(error));
        this.loading.set(false);
      },
    });
  }

  statusLabel(status: string): string {
    const labels: Record<string, string> = {
      requested: 'Jóváhagyásra vár',
      approved: 'Jóváhagyva',
      active: 'Folyamatban',
      completed: 'Befejezve',
      cancelled: 'Lemondva',
    };
    return labels[status] ?? status;
  }

  canCancel(rental: Rental): boolean {
    if (rental.status === 'requested') return true;
    if (rental.status !== 'approved') return false;
    const today = new Date();
    const localToday = [today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0')].join('-');
    return rental.start_date.slice(0, 10) > localToday;
  }

  async cancel(rental: Rental): Promise<void> {
    if (this.cancellingId() !== null) return;
    if (!confirm(`Biztosan lemondod a(z) #${rental.id} bérlést?`)) return;

    this.error.set('');
    this.created.set(false);
    this.cancellingId.set(rental.id);
    try {
      const updated = await firstValueFrom(this.api.cancelRental(rental.id));
      this.rentals.update((all) => all.map((item) => item.id === rental.id ? updated : item));
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.cancellingId.set(null);
    }
  }
}
