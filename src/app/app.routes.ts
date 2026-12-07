import { Routes } from '@angular/router';

// routes for the app
export const routes: Routes = [
  { path: '', title: 'Watching · Bingebun', loadComponent: () => import('./pages/watching.page').then((m) => m.WatchingPage) },
  { path: 'waiting', title: 'Waiting Room · Bingebun', loadComponent: () => import('./pages/waiting.page').then((m) => m.WaitingPage) },
  { path: 'finished', title: 'Finished · Bingebun', loadComponent: () => import('./pages/finished.page').then((m) => m.FinishedPage) },
  { path: 'tiers', title: 'Tier List · Bingebun', loadComponent: () => import('./pages/tiers.page').then((m) => m.TiersPage) },
  { path: 'search', title: 'Search · Bingebun', loadComponent: () => import('./pages/search.page').then((m) => m.SearchPage) },
  { path: 'anime/:id', title: 'Show details · Bingebun', loadComponent: () => import('./pages/detail.page').then((m) => m.DetailPage) },
  { path: '**', redirectTo: '' },
];
