import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

/**
 *
 * Only lets admins open the page. Logged-out users go to /login; patients and doctors go to the home page.
 *
 * @param route The route being opened.
 * @param state The router state; state.url is the page being opened.
 * @returns true to open the page, or a UrlTree that sends the user somewhere else.
 *
 */
export const adminGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);

  // not logged in -> log in first, then come back
  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  // logged in as admin -> OK
  if (auth.user().role == 'admin') {
    return true;
  }

  // logged in, but a patient or doctor -> home page
  return router.createUrlTree(['/']);
};