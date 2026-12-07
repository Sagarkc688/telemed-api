import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { doctorGuard } from './doctor-guard';
import { Auth } from '../services/auth';
import { testProviders } from '../testing/test-providers';

describe('doctorGuard', () => {
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/my-availability' } as RouterStateSnapshot;
  const runGuard = () => TestBed.runInInjectionContext(() => doctorGuard(route, state));

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: testProviders });
  });

  it('should let a doctor in', () => {
    TestBed.inject(Auth).user.set({ user: 'drwilson', role: 'doctor' });
    expect(runGuard()).toBeTrue();
  });

  it('should send an admin to the home page', () => {
    TestBed.inject(Auth).user.set({ user: 'admin', role: 'admin' });
    const result = runGuard() as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/');
  });
});
