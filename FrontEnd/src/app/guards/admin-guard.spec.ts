import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { adminGuard } from './admin-guard';
import { Auth } from '../services/auth';
import { testProviders } from '../testing/test-providers';

describe('adminGuard', () => {
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/admin' } as RouterStateSnapshot;
  const runGuard = () => TestBed.runInInjectionContext(() => adminGuard(route, state));

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: testProviders });
  });

  it('should let an admin in', () => {
    TestBed.inject(Auth).user.set({ user: 'admin', role: 'admin' });
    expect(runGuard()).toBeTrue();
  });

  it('should send a patient to the home page', () => {
    TestBed.inject(Auth).user.set({ user: 'sarah', role: 'patient' });
    const result = runGuard() as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/');
  });

  it('should send a logged-out user to /login', () => {
    const result = runGuard() as UrlTree;
    expect(result.root.children['primary'].segments[0].path).toBe('login');
    expect(result.queryParams['returnUrl']).toBe('/admin');   // comes back here after logging in
  });
});
