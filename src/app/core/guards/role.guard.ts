import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { NzMessageService } from 'ng-zorro-antd/message';

import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const message = inject(NzMessageService);

  const requiredRoles = (route.data?.['roles'] as string[] | undefined) ?? [];
  if (requiredRoles.length === 0) {
    return true;
  }

  const authorized = requiredRoles.some((role) => authService.hasRole(role));
  if (authorized) {
    return true;
  }

  message.warning('Accès refusé: droits administrateur requis.');
  return router.createUrlTree(['/']);
};
