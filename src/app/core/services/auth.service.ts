import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, map, shareReplay, tap } from 'rxjs';

import { AuthApiService } from '../../api/auth-api.service';
import { AuthSession, LoginRequest, LoginResponse, RegisterRequest } from '../../models/auth.models';

const AUTH_STORAGE_KEY = 'cinema_auth_session';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly sessionSubject = new BehaviorSubject<AuthSession | null>(this.loadSession());

  readonly currentUser$ = this.sessionSubject
    .asObservable()
    .pipe(shareReplay({ bufferSize: 1, refCount: true }));

  /** Emits `true` when the user has a valid (non-expired) session. */
  readonly isLoggedIn$: Observable<boolean> = this.currentUser$.pipe(
    map((session) => session !== null)
  );

  /** Emits `true` when the current user holds the ADMIN role. */
  readonly isAdmin$: Observable<boolean> = this.currentUser$.pipe(
    map((session) => session?.role === 'ROLE_ADMIN')
  );

  constructor(
    private readonly authApi: AuthApiService,
    private readonly router: Router
  ) {}

  login(payload: LoginRequest): Observable<LoginResponse> {
    return this.authApi.login(payload).pipe(tap((response) => this.storeSession(response)));
  }

  register(payload: RegisterRequest): Observable<LoginResponse> {
    return this.authApi.register(payload).pipe(tap((response) => this.storeSession(response)));
  }

  logout(redirectToLogin = true): void {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    this.sessionSubject.next(null);

    if (redirectToLogin) {
      void this.router.navigate(['/login']);
    }
  }

  isAuthenticated(): boolean {
    return this.getValidSession() !== null;
  }

  hasRole(role: string): boolean {
    return this.getValidSession()?.role === role;
  }

  getAccessToken(): string | null {
    return this.getValidSession()?.accessToken ?? null;
  }

  getTokenType(): string {
    return this.getValidSession()?.tokenType ?? 'Bearer';
  }

  /**
   * Validate that a redirect URL is a safe, relative path to prevent open-redirect attacks.
   * Returns the URL unchanged when it starts with `/` and does not start with `//`.
   * Returns `'/'` for any invalid or absolute URL.
   */
  safeRedirectUrl(url: string): string {
    if (!url || typeof url !== 'string') {
      return '/';
    }

    const trimmed = url.trim();

    // Must start with exactly one slash (relative path).
    // Reject protocol-relative URLs (//evil.com) and absolute URLs (http://, javascript:, etc.)
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
      return trimmed;
    }

    return '/';
  }

  private storeSession(response: LoginResponse): void {
    const tokenType = response.tokenType || 'Bearer';
    const expiresIn = Number(response.expiresIn ?? 0);

    const session: AuthSession = {
      ...response,
      tokenType,
      expiresIn,
      expiresAt: Date.now() + expiresIn
    };

    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    this.sessionSubject.next(session);
  }

  private loadSession(): AuthSession | null {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    try {
      const session = JSON.parse(raw) as AuthSession;

      if (!session.accessToken || this.isExpired(session)) {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        return null;
      }

      return session;
    } catch {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
  }

  private getValidSession(): AuthSession | null {
    const session = this.sessionSubject.value;

    if (!session) {
      return null;
    }

    if (this.isExpired(session)) {
      this.logout(false);
      return null;
    }

    return session;
  }

  private isExpired(session: AuthSession): boolean {
    return Date.now() >= session.expiresAt;
  }
}
