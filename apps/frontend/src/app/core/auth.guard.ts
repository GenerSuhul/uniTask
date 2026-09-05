import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ApiService } from './api.service';
export const authGuard: CanActivateFn = async () => {
  const api = inject(ApiService),
    router = inject(Router);
  return (await api.restore()) ? true : router.createUrlTree(['/login']);
};
export const ownerGuard: CanActivateFn = () => {
  const api = inject(ApiService),
    router = inject(Router);
  return api.user()?.role.slug === 'product_owner' ? true : router.createUrlTree(['/home']);
};
