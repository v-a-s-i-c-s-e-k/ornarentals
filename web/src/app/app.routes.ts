import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AuthService } from './core/auth.service';
import { CatalogPage } from './pages/catalog.page';
import { LoginPage } from './pages/login.page';
import { PlantPage } from './pages/plant.page';
import { RegisterPage } from './pages/register.page';
import { RentalsPage } from './pages/rentals.page';

const customerGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.ensureLoaded();

  if (!auth.user()) {
    return router.createUrlTree(['/login'], { queryParams: { redirect: state.url } });
  }

  return auth.user()?.role === 'customer'
    ? true
    : router.createUrlTree(['/']);
};

export const routes: Routes = [
  { path: '', component: CatalogPage, title: 'Növények | Orna Rentals' },
  { path: 'plants/:id', component: PlantPage, title: 'Növény adatlap | Orna Rentals' },
  { path: 'login', component: LoginPage, title: 'Bejelentkezés | Orna Rentals' },
  { path: 'register', component: RegisterPage, title: 'Regisztráció | Orna Rentals' },
  { path: 'rentals', component: RentalsPage, canActivate: [customerGuard], title: 'Bérléseim | Orna Rentals' },
  { path: '**', redirectTo: '' },
];
