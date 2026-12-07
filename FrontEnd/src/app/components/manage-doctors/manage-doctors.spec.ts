import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ManageDoctors } from './manage-doctors';
import { testProviders } from '../../testing/test-providers';

describe('ManageDoctors', () => {
  let component: ManageDoctors;
  let fixture: ComponentFixture<ManageDoctors>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ManageDoctors],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(ManageDoctors);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should refuse a GMC number that is not 7 digits', () => {
    component.doctorForm.controls.gmc_number.setValue('123');
    expect(component.doctorForm.controls.gmc_number.valid).toBeFalse();
    component.doctorForm.controls.gmc_number.setValue('1234567');
    expect(component.doctorForm.controls.gmc_number.valid).toBeTrue();
  });

  it('should sort days into week order', () => {
    expect(component.sortDays(['Fri', 'Mon'])).toEqual(['Mon', 'Fri']);
  });
});
