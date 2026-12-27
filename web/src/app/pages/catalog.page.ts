import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService, Plant, PlantCategory, apiErrorMessage, formatPrice } from '../core/api.service';

@Component({
  selector: 'app-catalog-page',
  imports: [RouterLink],
  template: `
    <div class="container">
      <section class="hero">
        <div class="hero-copy">
          <span class="eyebrow">🌿 Zöldebb terek, egyszerűbben</span>
          <h1>Adj életet a tereidnek <em>növényekkel.</em></h1>
          <p>Válassz dísznövényeink közül, és béreld ki őket a számodra megfelelő időszakra.</p>
          <a class="button button-primary" href="#katalogus">Növények felfedezése <span aria-hidden="true">↗</span></a>
        </div>
        <div class="hero-illustration" aria-hidden="true">
          <div class="leaf-shape leaf-one">🌿</div>
          <div class="leaf-shape leaf-two">🍃</div>
          <span class="hero-plant">🪴</span>
          <span class="hero-bubble">Természetesen szebb.</span>
        </div>
      </section>

      <section id="katalogus" class="catalog-section">
        <div class="section-heading">
          <div>
            <span class="eyebrow">Katalógus</span>
            <h2>Válassz növényt</h2>
            <p class="muted">A feltüntetett árak napi bérleti díjak.</p>
          </div>
          <span class="result-count">{{ filteredPlants().length }} növény</span>
        </div>

        <div class="filters">
          <label class="field filter-search">
            <span>Keresés</span>
            <input #searchInput type="search" placeholder="Növény neve…" (input)="search.set(searchInput.value)" />
          </label>
          <label class="field filter-category">
            <span>Kategória</span>
            <select #categoryInput (change)="selectedCategory.set(categoryInput.value)">
              <option value="all">Minden kategória</option>
              @for (category of categories(); track category.id) {
                <option [value]="category.id">{{ category.name }}</option>
              }
            </select>
          </label>
        </div>

        @if (loading()) {
          <div class="info-state">Növények betöltése…</div>
        } @else if (error()) {
          <div class="alert alert-error" role="alert">{{ error() }}</div>
        } @else if (!filteredPlants().length) {
          <div class="info-state">Nincs a keresésnek megfelelő növény.</div>
        } @else {
          <div class="plant-grid">
            @for (plant of filteredPlants(); track plant.id) {
              <article class="plant-card">
                <a class="plant-card-link" [routerLink]="['/plants', plant.id]" [attr.aria-label]="plant.name + ' adatlapja'">
                  <div class="plant-image">
                    @if (plant.image_url) {
                      <img [src]="plant.image_url" [alt]="plant.name" loading="lazy" />
                    } @else {
                      <span class="plant-placeholder" aria-hidden="true">🪴</span>
                    }
                  </div>
                  <div class="plant-card-body">
                    <span class="tag">{{ plant.category?.name || 'Dísznövény' }}</span>
                    <h3>{{ plant.name }}</h3>
                    <p class="card-description">{{ plant.description || 'Dekoratív növény otthonra vagy irodába.' }}</p>
                    <div class="card-bottom">
                      <div><strong>{{ formatPrice(plant.daily_price) }}</strong><span> / nap</span></div>
                      <span class="card-arrow" aria-hidden="true">↗</span>
                    </div>
                  </div>
                </a>
              </article>
            }
          </div>
        }
      </section>
    </div>
  `,
})
export class CatalogPage {
  private readonly api = inject(ApiService);
  readonly formatPrice = formatPrice;
  readonly plants = signal<Plant[]>([]);
  readonly categories = signal<PlantCategory[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly search = signal('');
  readonly selectedCategory = signal('all');

  readonly filteredPlants = computed(() => {
    const text = this.search().trim().toLocaleLowerCase('hu');
    const category = this.selectedCategory();

    return this.plants().filter((plant) =>
      (category === 'all' || plant.plant_category_id === Number(category)) &&
      (text === '' || plant.name.toLocaleLowerCase('hu').includes(text)),
    );
  });

  constructor() {
    this.api.getPlants().subscribe({
      next: (plants) => {
        this.plants.set(plants);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(apiErrorMessage(error));
        this.loading.set(false);
      },
    });

    this.api.getCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => { /* A katalógus kategóriaszűrő nélkül is használható. */ },
    });
  }
}
