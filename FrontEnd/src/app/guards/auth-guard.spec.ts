import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { authGuard } from './auth-guard';
import { Auth } from '../services/auth';
import { testProviders } from '../testing/test-providers';

describe('authGuard', () => {
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/appointments' } as RouterStateSnapshot;
  const runGuard = () => TestBed.runInInjectionContext(() => authGuard(route, state));

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: testProviders });
  });

  it('should let a logged-in user in', () => {
    TestBed.inject(Auth).user.set({ user: 'sarah', role: 'patient' });
    expect(runGuard()).toBeTrue();
  });

  it('should send a logged-out user to /login and remember the page', () => {
    const result = runGuard() as UrlTree;
    expect(result.root.children['primary'].segments[0].path).toBe('login');
    expect(result.queryParams['returnUrl']).toBe('/appointments');   // comes back here after logging in
  });
});
