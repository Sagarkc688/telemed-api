import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NotesForm } from './notes-form';
import { testProviders } from '../../testing/test-providers';

describe('NotesForm', () => {
  let component: NotesForm;
  let fixture: ComponentFixture<NotesForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NotesForm],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(NotesForm);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('appointment', {
      _id: 'c1', urgency_level: 'medium', consultation_notes: null, appointment: { status: 'booked' }
    });
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should need a diagnosis', () => {
    expect(component.notesForm.valid).toBeFalse();
    component.notesForm.controls.diagnosis.setValue('Mild eczema');
    expect(component.notesForm.valid).toBeTrue();
  });

  it('should start with the appointment\'s urgency', () => {
    expect(component.notesForm.value.urgency_level).toBe('medium');
  });

  it('should refuse a follow-up date in the past', () => {
    component.notesForm.controls.follow_up_date.setValue('2020-01-01');
    expect(component.notesForm.controls.follow_up_date.valid).toBeFalse();
  });
});
