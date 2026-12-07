import { TestBed } from '@angular/core/testing';
import { DoctorData } from './doctor-data';

describe('DoctorData', () => {
  let service: DoctorData;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DoctorData);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should turn a specialty into a CSS class', () => {
    expect(service.specialtyClass('Mental Health')).toBe('spec-mental-health');
  });

  it('should build the photo path', () => {
    expect(service.doctorImage('D101')).toBe('images/doctors/D101.jpg');
  });

  it('should sort working days into week order', () => {
    expect(service.sortDays(['Fri', 'Mon', 'Wed'])).toBe('Mon, Wed, Fri');
  });

  it('should write an About paragraph from the doctor data', () => {
    const about = service.doctorAbout({
      name: 'Dr Test', specialty: 'Cardiology', years_experience: 12,
      available_days: ['Wed', 'Mon'], clinic: { name: 'Newry Health Centre' }
    });
    expect(about).toContain('12 years');
    expect(about).toContain('Newry Health Centre');
    expect(about).toContain('Mondays and Wednesdays');
  });
});
