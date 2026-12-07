import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { authInterceptor } from './auth-interceptor';
import { fakeToken } from '../testing/test-providers';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  const token = fakeToken({ user: 'sarah', role: 'patient', exp: Math.floor(Date.now() / 1000) + 3600 });

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => sessionStorage.clear());

  it('should add x-access-token to requests for our API when logged in', () => {
    sessionStorage.setItem('token', token);
    http.get('http://localhost:5001/api/v1.0/consultations').subscribe();
    const req = httpMock.expectOne('http://localhost:5001/api/v1.0/consultations');
    expect(req.request.headers.get('x-access-token')).toBe(token);
    req.flush([]);
  });

  it('should NOT send the token to other websites', () => {
    sessionStorage.setItem('token', token);
    http.get('https://example.com/data').subscribe();
    const req = httpMock.expectOne('https://example.com/data');
    expect(req.request.headers.has('x-access-token')).toBeFalse();
    req.flush({});
  });

  it('should not add a token when logged out', () => {
    http.get('http://localhost:5001/api/v1.0/doctors').subscribe();
    const req = httpMock.expectOne('http://localhost:5001/api/v1.0/doctors');
    expect(req.request.headers.has('x-access-token')).toBeFalse();
    req.flush([]);
  });

  it('should send the user to log in again when the token has expired (401)', () => {
    sessionStorage.setItem('token', token);
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate');

    http.get('http://localhost:5001/api/v1.0/consultations').subscribe({ error: () => {} });
    httpMock.expectOne('http://localhost:5001/api/v1.0/consultations')
            .flush({ message: 'Token has expired' }, { status: 401, statusText: 'Unauthorized' });

    expect(sessionStorage.getItem('token')).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], jasmine.objectContaining({
      queryParams: jasmine.objectContaining({ expired: 'true' })
    }));
  });
});
