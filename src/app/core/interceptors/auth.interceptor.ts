import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { NzMessageService } from 'ng-zorro-antd/message';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';

/**
 * Attach this token to HttpContext to mark a request as requiring authentication.
 * On 401, these requests trigger a redirect to /login with returnUrl.
 * Public requests (without this flag) show a non-blocking message instead.
 */
export const REQUIRES_AUTH = new HttpContextToken<boolean>(() => false);

const AUTH_ENDPOINTS = ['/login', '/register'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const message = inject(NzMessageService);

  const isAuthEndpoint = AUTH_ENDPOINTS.some((path) => req.url.endsWith(path));
  const token = authService.getAccessToken();
  const requiresAuth = req.context.get(REQUIRES_AUTH);

  // Attach token when available (even for public calls, backend may accept it)
  const authRequest = !isAuthEndpoint && token
    ? req.clone({
        setHeaders: {
          Authorization: `${authService.getTokenType()} ${token}`
        }
      })
    : req;

  return next(authRequest).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401 && !isAuthEndpoint) {
          if (requiresAuth) {
            // Protected action: clear session and redirect to login
            authService.logout(false);
            const returnUrl = router.routerState.snapshot.url;
            const safeReturnUrl = authService.safeRedirectUrl(returnUrl);
            void router.navigate(['/login'], {
              queryParams: { redirect: safeReturnUrl, reason: 'session_expired', url: req.url }
            });
            message.error('Session expirée. Veuillez vous reconnecter.');
          } else {
            // Public browsing: show non-blocking info message, do NOT redirect
            message.info('Connectez-vous pour accéder à cette fonctionnalité.');
          }
        } else if (error.status !== 401) {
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
