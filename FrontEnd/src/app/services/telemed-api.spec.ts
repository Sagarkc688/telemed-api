import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { TelemedApi } from './telemed-api';
import { testProviders } from '../testing/test-providers';

// HttpTestingController catches the requests, so we can check the URL,
// method, querystring and body WITHOUT calling the real Flask API
describe('TelemedApi', () => {
  let service: TelemedApi;
  let httpMock: HttpTestingController;
  const api = 'http://localhost:5001/api/v1.0';

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: testProviders });
    service = TestBed.inject(TelemedApi);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();          // fails if a request was made that no test expected
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('getDoctors should send only the filters that are filled in', () => {
    service.getDoctors({ specialty: 'Cardiology', city: '', accepting: 'true' }).subscribe();
    const req = httpMock.expectOne(r => r.url == api + '/doctors');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('specialty')).toBe('Cardiology');
    expect(req.request.params.get('accepting')).toBe('true');
    expect(req.request.params.has('city')).toBeFalse();
    req.flush([]);
  });

  it('getNearbyDoctors should send lat, lng and distance', () => {
    service.getNearbyDoctors(54.597, -5.93, 25).subscribe();
    const req = httpMock.expectOne(r => r.url == api + '/doctors/nearby');
    expect(req.request.params.get('lat')).toBe('54.597');
    expect(req.request.params.get('lng')).toBe('-5.93');
    expect(req.request.params.get('distance')).toBe('25');
    req.flush([]);
  });

  it('getConsultations should send page, page size and filters', () => {
    service.getConsultations(2, 5, { status: 'completed', symptom: '' }).subscribe();
    const req = httpMock.expectOne(r => r.url == api + '/consultations');
    expect(req.request.params.get('pn')).toBe('2');
    expect(req.request.params.get('ps')).toBe('5');
    expect(req.request.params.get('status')).toBe('completed');
    expect(req.request.params.has('symptom')).toBeFalse();
    req.flush([]);
  });

  it('addSymptom should POST form data (the API reads request.form)', () => {
    service.addSymptom('c1', { name: 'Cough', severity: 4, duration_days: 3 }).subscribe();
    const req = httpMock.expectOne(api + '/consultations/c1/symptoms');
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBeTrue();
    expect(req.request.body.get('name')).toBe('Cough');
    expect(req.request.body.get('severity')).toBe('4');
    req.flush({});
  });

  it('updateConsultation should PUT only the fields given', () => {
    service.updateConsultation('c1', { status: 'cancelled' }).subscribe();
    const req = httpMock.expectOne(api + '/consultations/c1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.get('status')).toBe('cancelled');
    expect(req.request.body.has('date')).toBeFalse();
    req.flush({});
  });

  it('deleteDoctor should send a DELETE', () => {
    service.deleteDoctor('abc123').subscribe();
    const req = httpMock.expectOne(api + '/doctors/abc123');
    expect(req.request.method).toBe('DELETE');
    req.flush({});
  });

  it('getTopMedicines should send specialty and limit', () => {
    service.getTopMedicines('Cardiology', 3).subscribe();
    const req = httpMock.expectOne(r => r.url == api + '/analytics/top-medicines');
    expect(req.request.params.get('specialty')).toBe('Cardiology');
    expect(req.request.params.get('limit')).toBe('3');
    req.flush([]);
  });
});
