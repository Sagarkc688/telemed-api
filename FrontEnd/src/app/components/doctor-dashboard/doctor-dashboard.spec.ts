import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DoctorDashboard } from './doctor-dashboard';
import { testProviders } from '../../testing/test-providers';

describe('DoctorDashboard', () => {
  let component: DoctorDashboard;
  let fixture: ComponentFixture<DoctorDashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DoctorDashboard],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(DoctorDashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should sort appointments by date and time', () => {
    const list = [
      { appointment: { date: '2030-01-02', time_slot: '09:00' } },
      { appointment: { date: '2030-01-01', time_slot: '14:30' } },
      { appointment: { date: '2030-01-01', time_slot: '10:00' } }
    ];
    const sorted = component.sortByTime(list);
    expect(sorted.map(a => a.appointment.time_slot)).toEqual(['10:00', '14:30', '09:00']);
  });

  it('should make initials and a symptom preview', () => {
    expect(component.initials("Mark O'Neill")).toBe('MO');
    expect(component.symptomPreview({ symptoms: [] })).toBe('No symptoms added yet');
    expect(component.symptomPreview({ symptoms: [{ name: 'Rash' }, { name: 'Itch' }] })).toBe('Rash, Itch');
  });

  it('should start the week on a Monday', () => {
    expect(component.startOfWeek().getDay()).toBe(1);
  });
});
