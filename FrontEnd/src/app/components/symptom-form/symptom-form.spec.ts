import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SymptomForm } from './symptom-form';
import { testProviders } from '../../testing/test-providers';

describe('SymptomForm', () => {
  let component: SymptomForm;
  let fixture: ComponentFixture<SymptomForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SymptomForm],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(SymptomForm);
    component = fixture.componentInstance;
    // give the @Inputs a value, like the parent page does
    fixture.componentRef.setInput('consultationId', 'c1');
    fixture.componentRef.setInput('existingSymptoms', [{ name: 'Headache' }]);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should need a symptom name', () => {
    expect(component.symptomForm.controls.name.valid).toBeFalse();
  });

  it('our noDuplicate validator should refuse a symptom that is already listed', () => {
    component.symptomForm.controls.name.setValue('headache');        // different case on purpose
    expect(component.symptomForm.controls.name.errors?.duplicate).toBeTrue();
    component.symptomForm.controls.name.setValue('Cough');
    expect(component.symptomForm.controls.name.valid).toBeTrue();
  });

  it('should only allow severity 1 to 10', () => {
    component.symptomForm.controls.severity.setValue(11);
    expect(component.symptomForm.controls.severity.valid).toBeFalse();
    component.symptomForm.controls.severity.setValue(8);
    expect(component.severityWord()).toBe('Severe');
  });
});
