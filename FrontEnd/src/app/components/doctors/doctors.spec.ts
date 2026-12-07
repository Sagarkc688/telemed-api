import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { Doctors } from './doctors';
import { testProviders } from '../../testing/test-providers';

describe('Doctors', () => {
  let component: Doctors;
  let fixture: ComponentFixture<Doctors>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Doctors],
      providers: testProviders
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Doctors);
    component = fixture.componentInstance;
    fixture.detectChanges();                 // ngOnInit -> GET /doctors
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load all doctors when there are no filters in the URL', () => {
    expect(component.hasFilters()).toBeFalse();
    expect(component.isNearby()).toBeFalse();
    const req = httpMock.expectOne('http://localhost:5001/api/v1.0/doctors');
    req.flush([{ _id: '1', doctor_id: 'D101', name: 'Dr Test Person', specialty: 'Cardiology',
                 accepting_patients: true, available_days: ['Mon'], years_experience: 5,
                 rating: 4.5, clinic: { name: 'Test Clinic', city: 'Belfast' } }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Dr Test Person');
  });
});
