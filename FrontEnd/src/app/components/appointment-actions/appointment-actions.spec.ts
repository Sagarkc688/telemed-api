import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AppointmentActions } from './appointment-actions';
import { Auth } from '../../services/auth';
import { testProviders } from '../../testing/test-providers';

describe('AppointmentActions', () => {
  let component: AppointmentActions;
  let fixture: ComponentFixture<AppointmentActions>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppointmentActions],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(AppointmentActions);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('appointment', {
      _id: 'c1', appointment: { date: '2030-01-10', time_slot: '10:00', type: 'video', status: 'booked' }
    });
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('a patient can change a booked appointment, a doctor cannot', () => {
    const auth = TestBed.inject(Auth);
    auth.user.set({ role: 'patient' });
    expect(component.canChange()).toBeTrue();
    auth.user.set({ role: 'doctor' });
    expect(component.canChange()).toBeFalse();
  });

  it('should refuse to reschedule into the past', () => {
    component.rescheduleForm.controls.date.setValue('2020-01-01');
    expect(component.rescheduleForm.controls.date.valid).toBeFalse();
  });
});
