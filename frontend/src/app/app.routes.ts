import { inject } from '@angular/core';
import { Routes, Router, CanActivateFn } from '@angular/router';
import { Api, home } from './api';
const guard: CanActivateFn = async (route) => {
  const api = inject(Api),
    router = inject(Router);
  if (!api.session()) await api.renew().catch(() => false);
  const user = api.session(),
    role = route.data['role'];
  return !user
    ? router.parseUrl('/acceso')
    : !role || user.role === role || router.parseUrl(home(user.role));
};
export const routes: Routes = [
  { path: 'acceso', loadComponent: () => import('./login').then((m) => m.Login) },
  ...[
    ['alumno/inicio', 'STUDENT'],
    ['alumno/reservar', 'STUDENT'],
    ['alumno/agenda', 'STUDENT'],
    ['instructor/agenda', 'INSTRUCTOR'],
    ['instructor/clases/:id', 'INSTRUCTOR'],
    ['admin/agenda', 'ADMIN'],
    ['admin/reservar', 'ADMIN'],
    ['admin/catalogos', 'ADMIN'],
    ['admin/indicadores', 'ADMIN'],
    ['avisos', ''],
  ].map(([path, role]) => ({
    path,
    data: { role },
    canActivate: [guard],
    loadComponent: () => import('./desk').then((m) => m.Desk),
  })),
  { path: '**', redirectTo: 'acceso' },
];
