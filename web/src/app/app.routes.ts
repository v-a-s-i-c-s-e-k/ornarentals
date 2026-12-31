import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AuthService } from './core/auth.service';
import { CatalogPage } from './pages/catalog.page';
import { LoginPage } from './pages/login.page';
import { PlantPage } from './pages/plant.page';
import { RegisterPage } from './pages/register.page';
import { RentalsPage } from './pages/rentals.page';
import { StaffRentalsPage } from './pages/staff-rentals.page';
import { AdminPlantsPage } from './pages/admin-plants.page';
import { AdminCategoriesPage } from './pages/admin-categories.page';
import { AdminUsersPage } from './pages/admin-users.page';

const roleGuard = (roles: Array<'admin' | 'associate' | 'customer'>): CanActivateFn =>
  async (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    await auth.ensureLoaded();

    const user = auth.user();
    if (!user) {
      return router.createUrlTree(['/login'], { queryParams: { redirect: state.url } });
    }

    return roles.includes(user.role)
      ? true
      : router.createUrlTree(['/']);
  };

const customerGuard = roleGuard(['customer']);
const staffGuard = roleGuard(['admin', 'associate']);
const adminGuard = roleGuard(['admin']);

export const routes: Routes = [
  { path: '', component: CatalogPage, title: 'Növények | Orna Rentals' },
  { path: 'plants/:id', component: PlantPage, title: 'Növény adatlap | Orna Rentals' },
  { path: 'login', component: LoginPage, title: 'Bejelentkezés | Orna Rentals' },
  { path: 'register', component: RegisterPage, title: 'Regisztráció | Orna Rentals' },
  { path: 'rentals', component: RentalsPage, canActivate: [customerGuard], title: 'Bérléseim | Orna Rentals' },
  { path: 'staff/rentals', component: StaffRentalsPage, canActivate: [staffGuard], title: 'Bérléskezelés | Orna Rentals' },
  { path: 'admin/plants', component: AdminPlantsPage, canActivate: [adminGuard], title: 'Növénykezelés | Orna Rentals' },
  { path: 'admin/categories', component: AdminCategoriesPage, canActivate: [adminGuard], title: 'Kategóriák | Orna Rentals' },
  { path: 'admin/users', component: AdminUsersPage, canActivate: [adminGuard], title: 'Felhasználók | Orna Rentals' },
  { path: '**', redirectTo: '' },
];
