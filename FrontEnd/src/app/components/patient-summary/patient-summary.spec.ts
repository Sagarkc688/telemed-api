import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PatientSummary } from './patient-summary';
import { testProviders } from '../../testing/test-providers';

describe('PatientSummary', () => {
  let component: PatientSummary;
  let fixture: ComponentFixture<PatientSummary>;

  const visit = (date: string, severities: number[], extra: any = {}) => ({
    appointment: { date, time_slot: '10:00', status: 'completed' },
    doctor: { name: 'Dr Test' },
    symptoms: severities.map((s, i) => ({ name: 'S' + i, severity: s })),
    prescriptions: [], ...extra
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PatientSummary],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(PatientSummary);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should work out the average severity per appointment', () => {
    component.consultations = [visit('2026-01-01', [8, 6]), visit('2026-02-01', [2])];
    expect(component.severityPoints().map(p => p.value)).toEqual([7, 2]);
    expect(component.averageSeverity()).toBe('4.5');
    expect(component.chartSummary()).toContain('went down from 7 to 2');
  });

  it('should collect prescriptions, newest first', () => {
    component.consultations = [
      visit('2026-01-01', [], { prescriptions: [{ medicine: 'A' }] }),
      visit('2026-02-01', [], { prescriptions: [{ medicine: 'B' }] })
    ];
    expect(component.prescriptions().map(p => p.medicine)).toEqual(['B', 'A']);
  });

  it('should keep chart points inside the drawing', () => {
    expect(component.y(10)).toBe(20);
    expect(component.y(0)).toBe(component.chartHeight - 20);
  });
});
