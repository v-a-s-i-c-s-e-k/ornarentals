import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ApiService, Plant, PlantCategory, apiErrorMessage, formatPrice,
} from '../core/api.service';

interface CatalogCard {
  plant: Plant;
  displayName: string;
  latinName: string;
  height: string | null;
  potDiameter: string | null;
  summary: string;
}

function formatMeters(centimeters: number): string {
  return (centimeters / 100).toLocaleString('hu-HU', {
    maximumFractionDigits: 2,
  });
}

function toCatalogCard(plant: Plant): CatalogCard {
  const name = plant.name.match(/^(.*?)\s*\(([^()]*)\)$/);
  const description = plant.description ?? '';
  const height = description.match(
    /Becsült kiszállításkori magasság kaspóval együtt:\s*(\d+)\s*[–-]\s*(\d+)\s*cm/i,
  );
  const pot = description.match(
    /Nagyméretű dekoratív kaspó:\s*kb\.\s*(\d+)\s*[–-]\s*(\d+)\s*cm átmérő/i,
  );

  return {
    plant,
    displayName: name?.[1]?.trim() || plant.name,
    latinName: name?.[2]?.trim() || '',
    height: height ? `${formatMeters(Number(height[1]))}–${formatMeters(Number(height[2]))} m` : null,
    potDiameter: pot ? `Ø ${pot[1]}–${pot[2]} cm` : null,
    summary: description.split('Becsült kiszállításkori magasság')[0].trim()
      || 'Nagyméretű trópusi növény reprezentatív belső terekbe.',
  };
}

@Component({
  selector: 'app-catalog-page',
  imports: [RouterLink],
  template: `
    <div class="container">
      <section class="hero">
        <div class="hero-copy">
          <span class="eyebrow">🌴 Trópusi növények nagy terekhez</span>
          <h1>Alakítsd át a tereidet <em>trópusi óriásokkal.</em></h1>
          <p>Bérelj nagyméretű trópusi fákat, pálmákat és látványos levéldísznövényeket, dekoratív kaspóval együtt. A kiszállítás és visszaszállítás külön egyeztetendő.</p>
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
            <p class="muted">A feltüntetett napi ár tartalmazza a dekoratív kaspót. A szállítás külön egyeztetendő.</p>
          </div>
          <span class="result-count">{{ filteredCards().length }} növény</span>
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
        } @else if (!filteredCards().length) {
          <div class="info-state">Nincs a keresésnek megfelelő növény.</div>
        } @else {
          <div class="plant-grid">
            @for (card of filteredCards(); track card.plant.id) {
              <article class="plant-card">
                <a class="plant-card-link" [routerLink]="['/plants', card.plant.id]"
                  [attr.aria-label]="card.plant.name + ' adatlapja'">
                  <div class="catalog-image-frame">
                    @if (card.plant.image_url) {
                      <img [src]="card.plant.image_url" [alt]="card.plant.name" loading="lazy" />
                    } @else {
                      <span class="plant-placeholder" aria-hidden="true">🪴</span>
                    }
                  </div>
                  <div class="plant-card-body">
                    <h3 class="plant-name">{{ card.displayName }}</h3>
                    <p class="plant-latin">{{ card.latinName }}</p>
                    <div class="plant-meta">
                      @if (card.height) {
                        <span>{{ card.height }}</span>
                      }
                      @if (card.potDiameter) {
                        <span>{{ card.potDiameter }}</span>
                      }
                    </div>
                    <p class="card-description">{{ card.summary }}</p>
                    <div class="card-bottom">
                      <div><strong>{{ formatPrice(card.plant.daily_price) }}</strong><span> / nap</span></div>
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
  styles: [`
    /* A kártyák magassága, képe és árpozíciója minden sornál egységes. */
    .plant-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      grid-auto-rows: 1fr;
      align-items: stretch;
      gap: 24px;
    }
    .plant-card {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-width: 0;
      overflow: hidden;
    }
    .plant-card-link {
      display: flex;
      flex: 1;
      flex-direction: column;
      height: 100%;
      min-width: 0;
    }
    /* Saját osztály: a globális .plant-image 245px-es, cover szabálya
       nem érvényesül a katalóguskártyák fotóira. */
    .catalog-image-frame {
      display: flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 380px;
      width: 100%;
      height: 380px;
      min-width: 0;
      overflow: hidden;
      background: #e8eee6;
    }
    .catalog-image-frame img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: contain;
      object-position: center center;
    }
    .catalog-image-frame .plant-placeholder {
      display: grid;
      place-items: center;
      width: 100%;
      height: 100%;
    }
    .plant-card-body {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
      padding: 21px 22px 19px;
    }
    .plant-card-body .plant-name {
      margin: 0 0 3px;
      min-height: 2.65em;
      line-height: 1.32;
      font-size: 1.2rem;
      overflow-wrap: anywhere;
    }
    .plant-latin {
      min-height: 1.5em;
      margin: 0 0 12px;
      color: var(--muted);
      font-size: 0.88rem;
      font-style: italic;
      line-height: 1.5;
    }
    .plant-meta {
      display: flex;
      flex-wrap: wrap;
      align-content: flex-start;
      gap: 6px 9px;
      min-height: 2.65rem;
      margin-bottom: 12px;
    }
    .plant-meta span {
      display: inline-flex;
      align-items: center;
      padding: 6px 9px;
      border-radius: 7px;
      background: var(--sage-pale);
      color: var(--pine);
      font-size: 0.76rem;
      font-weight: 700;
      line-height: 1.25;
      white-space: nowrap;
    }
    .plant-card-body .card-description {
      display: -webkit-box;
      height: 3em;
      min-height: 3em;
      margin: 0 0 16px;
      overflow: hidden;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      line-clamp: 2;
      color: var(--muted);
      font-size: 0.9rem;
      line-height: 1.5;
    }
    .plant-card-body .card-bottom {
      margin-top: auto;
      padding-top: 16px;
    }
    @media (max-width: 950px) {
      .plant-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .catalog-image-frame { height: 360px; flex-basis: 360px; }
    }
    @media (max-width: 640px) {
      .plant-grid { grid-template-columns: minmax(0, 1fr); gap: 18px; }
      .catalog-image-frame { height: 390px; flex-basis: 390px; }
    }
  `],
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

  readonly filteredCards = computed(() => {
    const text = this.search().trim().toLocaleLowerCase('hu');
    const category = this.selectedCategory();

    return this.plants()
      .filter((plant) =>
        (category === 'all' || plant.plant_category_id === Number(category)) &&
        (text === '' || plant.name.toLocaleLowerCase('hu').includes(text)),
      )
      .map(toCatalogCard);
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
