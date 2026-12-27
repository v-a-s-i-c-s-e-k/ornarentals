import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, from, switchMap } from 'rxjs';
import { AuthService } from './auth.service';

export interface PlantCategory {
  id: number;
  name: string;
  description: string | null;
}

export interface Plant {
  id: number;
  plant_category_id: number;
  name: string;
  description: string | null;
  daily_price: string;
  stock_quantity: number;
  image_url: string | null;
  is_active: boolean;
  category?: PlantCategory;
}

export interface PlantAvailability {
  plant_id: number;
  start_date: string;
  end_date: string;
  stock_quantity: number;
  available_quantity: number;
}

export interface RentalItem {
  id: number;
  plant_id: number;
  quantity: number;
  daily_price_at_booking: string;
  plant: Plant;
}

export interface Rental {
  id: number;
  status: string;
  start_date: string;
  end_date: string;
  notes: string | null;
  total_price: string;
  rental_items: RentalItem[];
}

export interface CreateRentalRequest {
  plant_id: number;
  quantity: number;
  start_date: string;
  end_date: string;
  notes: string;
}

export function formatPrice(price: string | number | null | undefined): string {
  return new Intl.NumberFormat('hu-HU', {
    style: 'currency',
    currency: 'HUF',
    maximumFractionDigits: 0,
  }).format(Number(price ?? 0));
}

export function apiErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'A szerver nem érhető el. Ellenőrizd, hogy fut-e a Laravel.';
    }

    const body = error.error as {
      message?: string;
      errors?: Record<string, string[]>;
    } | null;

    const firstError = Object.values(body?.errors ?? {}).flat()[0];
    if (firstError) {
      return firstError;
    }

    if (error.status === 401) {
      return 'A munkamenet lejárt. Jelentkezz be újra.';
    }

    if (error.status === 419) {
      return 'A biztonsági munkamenet lejárt. Próbáld újra.';
    }

    return body?.message || `A kérés sikertelen (HTTP ${error.status}).`;
  }

  return 'Váratlan hiba történt. Próbáld újra.';
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly base = '/api/v1';

  getPlants(): Observable<Plant[]> {
    return this.http.get<Plant[]>(`${this.base}/plants`);
  }

  getCategories(): Observable<PlantCategory[]> {
    return this.http.get<PlantCategory[]>(`${this.base}/plant-categories`);
  }

  getPlant(id: number): Observable<Plant> {
    return this.http.get<Plant>(`${this.base}/plants/${id}`);
  }

  getAvailability(id: number, startDate: string, endDate: string): Observable<PlantAvailability> {
    const params = new HttpParams()
      .set('start_date', startDate)
      .set('end_date', endDate);

    return this.http.get<PlantAvailability>(`${this.base}/plants/${id}/availability`, { params });
  }

  getRentals(): Observable<Rental[]> {
    return this.http.get<Rental[]>(`${this.base}/rentals`);
  }

  createRental(request: CreateRentalRequest): Observable<Rental> {
    return from(this.auth.ensureCsrf()).pipe(
      switchMap(() => this.http.post<Rental>(`${this.base}/rentals`, request)),
    );
  }

  cancelRental(id: number): Observable<Rental> {
    return from(this.auth.ensureCsrf()).pipe(
      switchMap(() => this.http.patch<Rental>(`${this.base}/rentals/${id}/cancel`, {})),
    );
  }
}
