import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

/**
 *
 * Only lets doctors open the page. Logged-out users go to /login; patients and admins go to the home page.
 *
 * @param route The route being opened.
 * @param state The router state; state.url is the page being opened.
 * @returns true to open the page, or a UrlTree that sends the user somewhere else.
 *
 */
export const doctorGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);

  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }
  if (auth.user().role == 'doctor') {
    return true;
  }
  return router.createUrlTree(['/']);
};