import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

/**
 *
 * Only lets logged-in users open the page. Anyone else goes to /login, with the page remembered in returnUrl.
 *
 * @param route The route being opened.
 * @param state The router state; state.url is the page being opened.
 * @returns true to open the page, or a UrlTree that sends the user somewhere else.
 *
 */
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);

  if (auth.isLoggedIn()) {
    return true;    // OK - open the page
  }

  // not logged in -> login page, then come back here afterwards
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};