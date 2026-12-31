import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService, StaffRental, apiErrorMessage, formatPrice } from '../core/api.service';

@Component({
  selector: 'app-staff-rentals-page',
  imports: [RouterLink],
  template: `
    <div class="container inner-page">
      <div class="admin-heading">
        <div>
          <span class="eyebrow">Munkatársi felület</span>
          <h1>Bérlések kezelése</h1>
          <p class="muted">A beérkező igények jóváhagyása és a bérlések állapotának kezelése.</p>
        </div>
        <button type="button" class="button button-secondary" (click)="reload()" [disabled]="loading()">
          Lista frissítése
        </button>
      </div>

      <div class="admin-stats">
        <div class="admin-stat"><span>Összes bérlés</span><strong>{{ rentals().length }}</strong></div>
        <div class="admin-stat"><span>Jóváhagyásra vár</span><strong>{{ count('requested') }}</strong></div>
        <div class="admin-stat"><span>Jóváhagyva</span><strong>{{ count('approved') }}</strong></div>
        <div class="admin-stat"><span>Folyamatban</span><strong>{{ count('active') }}</strong></div>
      </div>

      <div class="filters admin-filters">
        <label class="field filter-search">
          <span>Keresés</span>
          <input #query type="search" placeholder="Ügyfél neve, e-mail-címe vagy bérlésszám" (input)="search.set(query.value)" />
        </label>
        <label class="field filter-category">
          <span>Állapot</span>
          <select #selected (change)="statusFilter.set(selected.value)">
            <option value="all">Minden állapot</option>
            <option value="requested">Jóváhagyásra vár</option>
            <option value="approved">Jóváhagyva</option>
            <option value="active">Folyamatban</option>
            <option value="completed">Befejezve</option>
            <option value="cancelled">Lemondva</option>
          </select>
        </label>
      </div>

      @if (error()) {
        <div class="alert alert-error" role="alert">{{ error() }}</div>
      }
      @if (success()) {
        <div class="alert alert-success" role="status">{{ success() }}</div>
      }
      @if (loading()) {
        <div class="info-state">Bérlések betöltése…</div>
      } @else if (!filtered().length) {
        <div class="info-state">Nincs a szűrésnek megfelelő bérlés.</div>
      } @else {
        <div class="rental-list admin-rental-list">
          @for (rental of filtered(); track rental.id) {
            <article class="rental-card">
              <div class="rental-head">
                <div>
                  <span class="eyebrow">#{{ rental.id }} bérlés</span>
                  <h2>{{ rental.user?.name || 'Ismeretlen ügyfél' }}</h2>
                  <p class="admin-meta">{{ rental.user?.email }}</p>
                  <p class="admin-meta">{{ displayDate(rental.start_date) }} – {{ displayDate(rental.end_date) }}</p>
                </div>
                <span class="status-pill" [class]="'status-pill status-' + rental.status">
                  {{ statusName(rental.status) }}
                </span>
              </div>

              <div class="rental-items">
                @for (item of rental.rental_items; track item.id) {
                  <div class="rental-item">
                    <span class="item-leaf" aria-hidden="true">🪴</span>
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

              <div class="rental-bottom admin-rental-bottom">
                <div>
                  <span class="muted">Teljes bérleti díj</span>
                  <strong class="rental-price">{{ formatPrice(rental.total_price) }}</strong>
                </div>
                <div class="admin-actions">
                  @if (rental.status === 'requested') {
                    <button class="button button-primary" type="button" (click)="changeStatus(rental, 'approve')"
                      [disabled]="workingId() !== null">{{ workingId() === rental.id ? 'Mentés…' : 'Jóváhagyás' }}</button>
                    <button class="button button-outline-danger" type="button" (click)="changeStatus(rental, 'cancelled')"
                      [disabled]="workingId() !== null">Elutasítás / lemondás</button>
                  } @else if (rental.status === 'approved') {
                    <button class="button button-primary" type="button" (click)="changeStatus(rental, 'active')"
                      [disabled]="workingId() !== null">Bérlés elindítása</button>
                    <button class="button button-outline-danger" type="button" (click)="changeStatus(rental, 'cancelled')"
                      [disabled]="workingId() !== null">Lemondás</button>
                  } @else if (rental.status === 'active') {
                    <button class="button button-primary" type="button" (click)="changeStatus(rental, 'completed')"
                      [disabled]="workingId() !== null">Bérlés befejezése</button>
                  }
                </div>
              </div>
            </article>
          }
        </div>
      }
      <p class="helper-text">A jóváhagyásnál a backend ellenőrzi az időszakos készletet. A befejezett és lemondott bérlések előzményként megmaradnak.</p>
      <a routerLink="/" class="back-link">← Vissza a katalógushoz</a>
    </div>
  `,
})
export class StaffRentalsPage {
  private readonly api = inject(ApiService);
  readonly formatPrice = formatPrice;
  readonly rentals = signal<StaffRental[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly success = signal('');
  readonly workingId = signal<number | null>(null);
  readonly search = signal('');
  readonly statusFilter = signal('all');

  readonly filtered = computed(() => {
    const query = this.search().trim().toLocaleLowerCase('hu');
    return this.rentals().filter((rental) => {
      const matchesStatus = this.statusFilter() === 'all' || rental.status === this.statusFilter();
      const matchesQuery = !query ||
        String(rental.id).includes(query) ||
        (rental.user?.name ?? '').toLocaleLowerCase('hu').includes(query) ||
        (rental.user?.email ?? '').toLocaleLowerCase('hu').includes(query);
      return matchesStatus && matchesQuery;
    });
  });

  constructor() {
    void this.reload();
  }

  count(status: string): number {
    return this.rentals().filter((rental) => rental.status === status).length;
  }

  displayDate(date: string): string {
    const value = new Date(`${date.slice(0, 10)}T12:00:00`);
    return Number.isNaN(value.getTime()) ? date : value.toLocaleDateString('hu-HU');
  }

  statusName(status: string): string {
    const names: Record<string, string> = {
      requested: 'Jóváhagyásra vár',
      approved: 'Jóváhagyva',
      active: 'Folyamatban',
      completed: 'Befejezve',
      cancelled: 'Lemondva',
    };
    return names[status] ?? status;
  }

  async reload(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      this.rentals.set(await firstValueFrom(this.api.getStaffRentals()));
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  async changeStatus(rental: StaffRental, action: 'approve' | 'active' | 'completed' | 'cancelled'): Promise<void> {
    if (this.workingId() !== null) return;
    if (action === 'cancelled' && !confirm(`Biztosan lemondod a(z) #${rental.id} bérlést?`)) return;

    this.error.set('');
    this.success.set('');
    this.workingId.set(rental.id);
    try {
      const updated = action === 'approve'
        ? await firstValueFrom(this.api.approveRental(rental.id))
        : await firstValueFrom(this.api.updateRentalStatus(rental.id, action));
      this.rentals.update((items) => items.map((item) => item.id === rental.id ? updated : item));
      this.success.set(`A(z) #${rental.id} bérlés állapota sikeresen módosult.`);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.workingId.set(null);
    }
  }
}
