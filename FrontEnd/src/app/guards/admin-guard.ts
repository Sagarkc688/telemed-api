import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

/**
 * only lets ADMINS open the page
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