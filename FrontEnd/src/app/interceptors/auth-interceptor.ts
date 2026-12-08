import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Auth } from '../services/auth';

/**
 *
 * Runs on every HTTP request the app makes.
 * It adds the JWT as the x-access-token header (only for our own API), and if the API
 * answers 401 because the token has expired, it logs the user out and opens the login page.
 *
 * @param req The outgoing HTTP request.
 * @param next Sends the request on to the API.
 * @returns The response, or the error passed on to the component.
 *
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.getToken();

  // logged in? add the token header - but ONLY for our own API
  if (token && req.url.startsWith('http://localhost:5001')) {
    req = req.clone({ setHeaders: { 'x-access-token': token } });
  }

  return next(req).pipe(
    catchError(error => {
      // 401 on a protected route = token expired or logged out -> log in again
      const isLoginOrLogout = req.url.endsWith('/login') || req.url.endsWith('/logout');
      if (error.status == 401 && token && !isLoginOrLogout) {
        auth.clearToken();
        router.navigate(['/login'], {
          queryParams: { returnUrl: router.url, expired: 'true' }
        });
      }
      return throwError(() => error);   // pass the error on to the component
    })
  );
};