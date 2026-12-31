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

export interface StaffRental extends Rental {
  user: {
    id: number;
    name: string;
    email: string;
  };
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'associate' | 'customer';
}

export interface CreateRentalRequest {
  plant_id: number;
  quantity: number;
  start_date: string;
  end_date: string;
  notes: string;
}

export interface PlantPayload {
  plant_category_id: number;
  name: string;
  description: string | null;
  daily_price: number;
  stock_quantity: number;
  is_active: boolean;
}

export interface CategoryPayload {
  name: string;
  description: string | null;
}

export interface CreateAssociateRequest {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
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

  // Munkatársi bérléskezelés
  getStaffRentals(): Observable<StaffRental[]> {
    return this.http.get<StaffRental[]>(`${this.base}/staff/rentals`);
  }

  approveRental(id: number): Observable<StaffRental> {
    return from(this.auth.ensureCsrf()).pipe(
      switchMap(() => this.http.patch<StaffRental>(`${this.base}/staff/rentals/${id}/approve`, {})),
    );
  }

  updateRentalStatus(id: number, status: 'active' | 'completed' | 'cancelled'): Observable<StaffRental> {
    return from(this.auth.ensureCsrf()).pipe(
      switchMap(() => this.http.patch<StaffRental>(`${this.base}/staff/rentals/${id}/status`, { status })),
    );
  }

  // Növénykezelés – csak adminisztrátori használatra
  getAdminPlants(): Observable<Plant[]> {
    return this.http.get<Plant[]>(`${this.base}/admin/plants`);
  }

  createPlant(request: PlantPayload): Observable<Plant> {
    return from(this.auth.ensureCsrf()).pipe(
      switchMap(() => this.http.post<Plant>(`${this.base}/plants`, request)),
    );
  }

  updatePlant(id: number, request: Partial<PlantPayload>): Observable<Plant> {
    return from(this.auth.ensureCsrf()).pipe(
      switchMap(() => this.http.patch<Plant>(`${this.base}/plants/${id}`, request)),
    );
  }

  uploadPlantImage(id: number, file: File): Observable<Plant> {
    const formData = new FormData();
    formData.append('image', file, file.name);

    return from(this.auth.ensureCsrf()).pipe(
      switchMap(() => this.http.post<Plant>(`${this.base}/admin/plants/${id}/image`, formData)),
    );
  }

  deletePlantImage(id: number): Observable<Plant> {
    return from(this.auth.ensureCsrf()).pipe(
      switchMap(() => this.http.delete<Plant>(`${this.base}/admin/plants/${id}/image`)),
    );
  }

  // Kategóriakezelés
  createCategory(request: CategoryPayload): Observable<PlantCategory> {
    return from(this.auth.ensureCsrf()).pipe(
      switchMap(() => this.http.post<PlantCategory>(`${this.base}/plant-categories`, request)),
    );
  }

  updateCategory(id: number, request: CategoryPayload): Observable<PlantCategory> {
    return from(this.auth.ensureCsrf()).pipe(
      switchMap(() => this.http.patch<PlantCategory>(`${this.base}/plant-categories/${id}`, request)),
    );
  }

  // Felhasználók és új munkatársak
  getAdminUsers(): Observable<AdminUser[]> {
    return this.http.get<AdminUser[]>(`${this.base}/admin/users`);
  }

  createAssociate(request: CreateAssociateRequest): Observable<{ message: string; user: AdminUser }> {
    return from(this.auth.ensureCsrf()).pipe(
      switchMap(() => this.http.post<{ message: string; user: AdminUser }>(`${this.base}/admin/associates`, request)),
    );
  }
}
