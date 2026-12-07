import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Auth } from './auth';
import { testProviders, fakeToken } from '../testing/test-providers';

describe('Auth', () => {
  let httpMock: HttpTestingController;
  const inOneHour = Math.floor(Date.now() / 1000) + 3600;     // JWT "exp" is in seconds

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: testProviders });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => sessionStorage.clear());

  it('should start logged out', () => {
    const auth = TestBed.inject(Auth);
    expect(auth.isLoggedIn()).toBeFalse();
  });

  it('login should send Basic Auth and store the token', () => {
    const auth = TestBed.inject(Auth);
    auth.login('sarah', 'patient123').subscribe();

    const req = httpMock.expectOne('http://localhost:5001/api/v1.0/login');
    expect(req.request.headers.get('Authorization')).toBe('Basic ' + btoa('sarah:patient123'));

    const token = fakeToken({ user: 'sarah', role: 'patient', exp: inOneHour });
    req.flush({ token: token });

    expect(sessionStorage.getItem('token')).toBe(token);
    expect(auth.user().role).toBe('patient');      // read from the token's payload
    expect(auth.isLoggedIn()).toBeTrue();
  });

  it('should ignore an expired token', () => {
    sessionStorage.setItem('token', fakeToken({ user: 'sarah', role: 'patient', exp: 1000 }));
    const auth = TestBed.inject(Auth);
    expect(auth.isLoggedIn()).toBeFalse();
    expect(sessionStorage.getItem('token')).toBeNull();
  });

  it('should ignore a broken token', () => {
    sessionStorage.setItem('token', 'not-a-real-token');
    const auth = TestBed.inject(Auth);
    expect(auth.isLoggedIn()).toBeFalse();
  });

  it('clearToken should log out', () => {
    sessionStorage.setItem('token', fakeToken({ user: 'admin', role: 'admin', exp: inOneHour }));
    const auth = TestBed.inject(Auth);
    expect(auth.isLoggedIn()).toBeTrue();
    auth.clearToken();
    expect(auth.isLoggedIn()).toBeFalse();
    expect(sessionStorage.getItem('token')).toBeNull();
  });
});
