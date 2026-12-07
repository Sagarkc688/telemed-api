import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Prescriptions } from './prescriptions';
import { testProviders } from '../../testing/test-providers';

describe('Prescriptions', () => {
  let component: Prescriptions;
  let fixture: ComponentFixture<Prescriptions>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Prescriptions],
      providers: testProviders
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Prescriptions);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('consultationId', 'c1');
    fixture.componentRef.setInput('canEdit', true);
    fixture.detectChanges();                    // ngOnInit -> GET prescriptions
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load the prescriptions of its consultation and show them', () => {
    const req = httpMock.expectOne('http://localhost:5001/api/v1.0/consultations/c1/prescriptions');
    expect(req.request.method).toBe('GET');
    req.flush([{ _id: 'p1', medicine: 'Amoxicillin', dosage: '500mg', frequency: 'Three times a day', duration_days: 7 }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Amoxicillin');
  });

  it('should only allow 1 to 365 days', () => {
    component.prescriptionForm.controls.duration_days.setValue(400);
    expect(component.prescriptionForm.controls.duration_days.valid).toBeFalse();
  });
});
