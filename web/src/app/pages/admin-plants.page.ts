import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  ApiService, Plant, PlantCategory, PlantPayload, apiErrorMessage, formatPrice,
} from '../core/api.service';

function emptyForm(): PlantPayload {
  return {
    plant_category_id: 0,
    name: '',
    description: null,
    daily_price: 0,
    stock_quantity: 0,
    is_active: true,
  };
}

@Component({
  selector: 'app-admin-plants-page',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="container inner-page">
      <div class="admin-heading">
        <div>
          <span class="eyebrow">Adminisztráció</span>
          <h1>Növények kezelése</h1>
          <p class="muted">Növények hozzáadása, szerkesztése, készletkezelése és képfeltöltés.</p>
        </div>
        <button type="button" class="button button-secondary" (click)="newPlant()">+ Új növény</button>
      </div>

      @if (error()) {
        <div class="alert alert-error" role="alert">{{ error() }}</div>
      }
      @if (success()) {
        <div class="alert alert-success" role="status">{{ success() }}</div>
      }

      <div class="admin-layout">
        <section class="admin-card" aria-labelledby="plant-editor-title">
          <h2 id="plant-editor-title">{{ editingId() === null ? 'Új növény' : 'Növény szerkesztése' }}</h2>
          <p class="muted">Az ár napi bérleti díj forintban. A készlet nem csökkenthető a lefoglalt mennyiség alá.</p>

          <form (ngSubmit)="save()" #plantForm="ngForm">
            <label class="field">
              <span>Név</span>
              <input name="name" [(ngModel)]="draft.name" required maxlength="150" placeholder="Növény neve" />
            </label>
            <label class="field">
              <span>Kategória</span>
              <select name="plant_category_id" [(ngModel)]="draft.plant_category_id" required>
                <option [ngValue]="0" disabled>Válassz kategóriát</option>
                @for (category of categories(); track category.id) {
                  <option [ngValue]="category.id">{{ category.name }}</option>
                }
              </select>
            </label>
            <label class="field">
              <span>Leírás</span>
              <textarea name="description" [(ngModel)]="draft.description" rows="4" placeholder="Rövid ismertető"></textarea>
            </label>
            <div class="form-row">
              <label class="field">
                <span>Napi ár (Ft)</span>
                <input type="number" name="daily_price" [(ngModel)]="draft.daily_price"
                  min="0" max="99999999.99" step="0.01" required />
              </label>
              <label class="field">
                <span>Készlet (db)</span>
                <input type="number" name="stock_quantity" [(ngModel)]="draft.stock_quantity"
                  min="0" max="4294967295" step="1" required />
              </label>
            </div>
            <label class="admin-checkbox">
              <input type="checkbox" name="is_active" [(ngModel)]="draft.is_active" />
              <span>Aktív – megjelenhet a nyilvános katalógusban</span>
            </label>
            <div class="admin-actions">
              <button type="submit" class="button button-primary"
                [disabled]="saving() || !plantForm.valid || draft.plant_category_id === 0">
                {{ saving() ? 'Mentés…' : (editingId() === null ? 'Növény létrehozása' : 'Módosítások mentése') }}
              </button>
              @if (editingId() !== null) {
                <button type="button" class="button button-secondary" (click)="newPlant()">Mégsem</button>
              }
            </div>
          </form>
        </section>

        <section class="admin-card admin-list-card" aria-labelledby="plant-list-title">
          <div class="admin-list-heading">
            <h2 id="plant-list-title">Növényállomány</h2>
            <span class="result-count">{{ filtered().length }} növény</span>
          </div>
          <label class="field">
            <span>Keresés</span>
            <input #query type="search" placeholder="Növény neve vagy kategóriája" (input)="search.set(query.value)" />
          </label>
          @if (loading()) {
            <div class="info-state">Növények betöltése…</div>
          } @else if (!filtered().length) {
            <div class="info-state">Nincs megjeleníthető növény.</div>
          } @else {
            <div class="admin-entry-list">
              @for (plant of filtered(); track plant.id) {
                <article class="admin-plant-row" [class.admin-selected]="editingId() === plant.id">
                  <div class="admin-plant-picture">
                    @if (plant.image_url) {
                      <img [src]="plant.image_url" [alt]="plant.name" loading="lazy" />
                    } @else {
                      <span aria-hidden="true">🪴</span>
                    }
                  </div>
                  <div class="admin-plant-details">
                    <div class="admin-entry-header">
                      <div>
                        <h3>{{ plant.name }}</h3>
                        <p class="admin-meta">{{ plant.category?.name || 'Nincs kategória' }} · {{ formatPrice(plant.daily_price) }} / nap · {{ plant.stock_quantity }} db</p>
                      </div>
                      <span class="status-pill" [class.status-cancelled]="!plant.is_active" [class.status-approved]="plant.is_active">
                        {{ plant.is_active ? 'Aktív' : 'Inaktív' }}
                      </span>
                    </div>
                    <div class="admin-actions admin-small-actions">
                      <button type="button" class="button button-secondary" (click)="edit(plant)">Szerkesztés</button>
                      <button type="button" class="button button-secondary" (click)="toggleActive(plant)"
                        [disabled]="saving() || imageBusyId() !== null">
                        {{ plant.is_active ? 'Inaktiválás' : 'Aktiválás' }}
                      </button>
                    </div>
                    <div class="admin-image-tools">
                      <label class="field">
                        <span>Kép feltöltése/cseréje (JPG, PNG, WebP; max. 2 MB)</span>
                        <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                          (change)="uploadImage(plant, $event)" [disabled]="imageBusyId() !== null" />
                      </label>
                      @if (plant.image_url) {
                        <button type="button" class="button button-outline-danger" (click)="deleteImage(plant)"
                          [disabled]="imageBusyId() !== null">Kép eltávolítása</button>
                      }
                    </div>
                  </div>
                </article>
              }
            </div>
          }
        </section>
      </div>
      <p class="helper-text">Növényeket nem törlünk véglegesen, mert régebbi bérlések is hivatkozhatnak rájuk. Helyette az inaktiválás használható.</p>
      <a routerLink="/" class="back-link">← Vissza a katalógushoz</a>
    </div>
  `,
})
export class AdminPlantsPage {
  private readonly api = inject(ApiService);
  readonly formatPrice = formatPrice;
  readonly plants = signal<Plant[]>([]);
  readonly categories = signal<PlantCategory[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly imageBusyId = signal<number | null>(null);
  readonly error = signal('');
  readonly success = signal('');
  readonly editingId = signal<number | null>(null);
  readonly search = signal('');

  draft: PlantPayload = emptyForm();

  readonly filtered = computed(() => {
    const query = this.search().trim().toLocaleLowerCase('hu');
    return this.plants().filter((plant) => !query ||
      plant.name.toLocaleLowerCase('hu').includes(query) ||
      (plant.category?.name ?? '').toLocaleLowerCase('hu').includes(query));
  });

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [plants, categories] = await Promise.all([
        firstValueFrom(this.api.getAdminPlants()),
        firstValueFrom(this.api.getCategories()),
      ]);
      this.plants.set(plants);
      this.categories.set(categories);
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  newPlant(): void {
    this.editingId.set(null);
    this.draft = emptyForm();
    this.error.set('');
  }

  edit(plant: Plant): void {
    this.editingId.set(plant.id);
    this.draft = {
      plant_category_id: plant.plant_category_id,
      name: plant.name,
      description: plant.description,
      daily_price: Number(plant.daily_price),
      stock_quantity: plant.stock_quantity,
      is_active: plant.is_active,
    };
    this.error.set('');
    this.success.set('');
  }

  async save(): Promise<void> {
    if (this.saving()) return;
    this.error.set('');
    this.success.set('');
    this.saving.set(true);
    try {
      const payload: PlantPayload = {
        plant_category_id: Number(this.draft.plant_category_id),
        name: this.draft.name.trim(),
        description: this.draft.description?.trim() || null,
        daily_price: Number(this.draft.daily_price),
        stock_quantity: Number(this.draft.stock_quantity),
        is_active: Boolean(this.draft.is_active),
      };
      if (!payload.name || !payload.plant_category_id || !Number.isInteger(payload.stock_quantity)) {
        throw new Error('Ellenőrizd a nevet, a kategóriát és a készletet.');
      }

      const id = this.editingId();
      if (id === null) {
        await firstValueFrom(this.api.createPlant(payload));
      } else {
        await firstValueFrom(this.api.updatePlant(id, payload));
      }
      this.newPlant();
      await this.load();
      this.success.set(id === null ? 'A növény létrejött.' : 'A növény adatai frissültek.');
    } catch (error) {
      this.error.set(error instanceof Error && !(error instanceof TypeError) && error.message.startsWith('Ellenőrizd')
        ? error.message : apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  async toggleActive(plant: Plant): Promise<void> {
    if (this.saving()) return;
    if (plant.is_active && !confirm(`Biztosan inaktiválod ezt a növényt: ${plant.name}?`)) return;
    this.saving.set(true);
    this.error.set('');
    this.success.set('');
    try {
      const updated = await firstValueFrom(this.api.updatePlant(plant.id, { is_active: !plant.is_active }));
      this.plants.update((items) => items.map((item) => item.id === plant.id ? updated : item));
      if (this.editingId() === plant.id) this.edit(updated);
      this.success.set(updated.is_active ? 'A növény újra aktív.' : 'A növény inaktív lett.');
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  async uploadImage(plant: Plant, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.item(0);
    if (!file || this.imageBusyId() !== null) return;
    this.imageBusyId.set(plant.id);
    this.error.set('');
    this.success.set('');
    try {
      const updated = await firstValueFrom(this.api.uploadPlantImage(plant.id, file));
      this.plants.update((items) => items.map((item) => item.id === plant.id ? updated : item));
      this.success.set('A növény képe feltöltve.');
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      input.value = '';
      this.imageBusyId.set(null);
    }
  }

  async deleteImage(plant: Plant): Promise<void> {
    if (this.imageBusyId() !== null) return;
    if (!confirm(`Biztosan törlöd a(z) ${plant.name} képét?`)) return;
    this.imageBusyId.set(plant.id);
    this.error.set('');
    this.success.set('');
    try {
      const updated = await firstValueFrom(this.api.deletePlantImage(plant.id));
      this.plants.update((items) => items.map((item) => item.id === plant.id ? updated : item));
      this.success.set('A növény képe eltávolítva.');
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.imageBusyId.set(null);
    }
  }
}
