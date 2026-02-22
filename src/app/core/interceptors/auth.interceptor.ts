import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { NzMessageService } from 'ng-zorro-antd/message';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';

const PUBLIC_ENDPOINTS = ['/login', '/register'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const message = inject(NzMessageService);

  const isPublic = PUBLIC_ENDPOINTS.some((path) => req.url.endsWith(path));
  const token = authService.getAccessToken();

  const authRequest = !isPublic && token
    ? req.clone({
        setHeaders: {
          Authorization: `${authService.getTokenType()} ${token}`
        }
      })
    : req;

  return next(authRequest).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401 && !isPublic) {
          authService.logout(false);
          void router.navigate(['/login']);
          message.error('Session expirée. Veuillez vous reconnecter.');
        } else {
          message.error(extractBackendErrorMessage(error));
        }
      } else {
        message.error('Une erreur inattendue est survenue.');
      }

      return throwError(() => error);
    })
  );
};

function extractBackendErrorMessage(error: HttpErrorResponse): string {
  const payload = error.error;

  if (typeof payload === 'string' && payload.trim()) {
    return payload;
  }

  if (payload && typeof payload === 'object') {
    if ('message' in payload && typeof payload.message === 'string') {
      return payload.message;
    }

    if ('error' in payload && typeof payload.error === 'string') {
      return payload.error;
    }
  }

  if (error.status === 0) {
    return 'Impossible de joindre le serveur API.';
  }

  return `Erreur ${error.status}: ${error.statusText || 'requête échouée'}`;
}
