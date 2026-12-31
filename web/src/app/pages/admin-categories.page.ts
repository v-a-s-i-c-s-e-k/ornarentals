import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService, CategoryPayload, PlantCategory, apiErrorMessage } from '../core/api.service';

@Component({
  selector: 'app-admin-categories-page',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="container inner-page">
      <div class="admin-heading">
        <div>
          <span class="eyebrow">Adminisztráció</span>
          <h1>Növénykategóriák</h1>
          <p class="muted">Új kategóriák létrehozása és a meglévők módosítása.</p>
        </div>
        <a routerLink="/admin/plants" class="button button-secondary">Növénykezelés</a>
      </div>

      @if (error()) {
        <div class="alert alert-error" role="alert">{{ error() }}</div>
      }
      @if (success()) {
        <div class="alert alert-success" role="status">{{ success() }}</div>
      }

      <div class="admin-layout">
        <section class="admin-card" aria-labelledby="category-form-title">
          <h2 id="category-form-title">{{ editingId() === null ? 'Új kategória' : 'Kategória szerkesztése' }}</h2>
          <form (ngSubmit)="save()" #categoryForm="ngForm">
            <label class="field">
              <span>Kategória neve</span>
              <input name="name" [(ngModel)]="draft.name" required maxlength="100"
                placeholder="Például: Szobanövények" />
            </label>
            <label class="field">
              <span>Leírás</span>
              <textarea name="description" [(ngModel)]="draft.description" rows="4"
                placeholder="A kategória rövid leírása"></textarea>
            </label>
            <div class="admin-actions">
              <button type="submit" class="button button-primary" [disabled]="saving() || !categoryForm.valid">
                {{ saving() ? 'Mentés…' : (editingId() === null ? 'Kategória létrehozása' : 'Módosítások mentése') }}
              </button>
              @if (editingId() !== null) {
                <button type="button" class="button button-secondary" (click)="newCategory()">Mégsem</button>
              }
            </div>
          </form>
        </section>

        <section class="admin-card admin-list-card" aria-labelledby="category-list-title">
          <div class="admin-list-heading">
            <h2 id="category-list-title">Kategóriák</h2>
            <span class="result-count">{{ categories().length }} kategória</span>
          </div>
          @if (loading()) {
            <div class="info-state">Kategóriák betöltése…</div>
          } @else if (!categories().length) {
            <div class="info-state">Még nincs növénykategória.</div>
          } @else {
            <div class="admin-entry-list">
              @for (category of categories(); track category.id) {
                <article class="admin-category-row" [class.admin-selected]="editingId() === category.id">
                  <div>
                    <h3>{{ category.name }}</h3>
                    <p class="admin-meta">{{ category.description || 'Nincs leírás megadva.' }}</p>
                  </div>
                  <button type="button" class="button button-secondary" (click)="edit(category)">Szerkesztés</button>
                </article>
              }
            </div>
          }
        </section>
      </div>
      <p class="helper-text">Kategóriákat nem törlünk, mert már létrehozott növények hivatkozhatnak rájuk.</p>
    </div>
  `,
})
export class AdminCategoriesPage {
  private readonly api = inject(ApiService);
  readonly categories = signal<PlantCategory[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly editingId = signal<number | null>(null);

  draft: CategoryPayload = { name: '', description: null };

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.categories.set(await firstValueFrom(this.api.getCategories()));
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  newCategory(): void {
    this.editingId.set(null);
    this.draft = { name: '', description: null };
    this.error.set('');
  }

  edit(category: PlantCategory): void {
    this.editingId.set(category.id);
    this.draft = { name: category.name, description: category.description };
    this.error.set('');
    this.success.set('');
  }

  async save(): Promise<void> {
    if (this.saving()) return;
    this.error.set('');
    this.success.set('');
    this.saving.set(true);
    try {
      const payload: CategoryPayload = {
        name: this.draft.name.trim(),
        description: this.draft.description?.trim() || null,
      };
      if (!payload.name) {
        this.error.set('Add meg a kategória nevét.');
        return;
      }

      const id = this.editingId();
      if (id === null) {
        await firstValueFrom(this.api.createCategory(payload));
      } else {
        await firstValueFrom(this.api.updateCategory(id, payload));
      }
      this.newCategory();
      await this.load();
      this.success.set(id === null ? 'A kategória létrejött.' : 'A kategória módosítva.');
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
