import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const appRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home.page').then((m) => m.HomePageComponent)
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.page').then((m) => m.LoginPageComponent)
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register.page').then((m) => m.RegisterPageComponent)
  },
  {
    path: 'films',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/films/films-list/films-list.page').then((m) => m.FilmsListPageComponent)
  },
  {
    path: 'films/search',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/films/film-search-by-category/film-search-by-category.page').then(
        (m) => m.FilmSearchByCategoryPageComponent
      )
  },
  {
    path: 'projections',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/projections/projections-search/projections-search.page').then(
        (m) => m.ProjectionsSearchPageComponent
      )
  },
  {
    path: 'reservations',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/reservations/reservation-page/reservation.page').then(
        (m) => m.ReservationPageComponent
      )
  },
  {
    path: 'tickets',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ROLE_ADMIN'] },
    loadComponent: () =>
      import('./features/tickets/tickets-list/tickets-list.page').then((m) => m.TicketsListPageComponent)
  },
  {
    path: 'admin/films',
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ROLE_ADMIN'] },
    loadComponent: () =>
      import('./features/films/film-create/film-create.page').then((m) => m.FilmCreatePageComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
