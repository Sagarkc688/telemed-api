import { Component, EventEmitter, Input, Output } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { TelemedApi } from '../../services/telemed-api';

/**
 *
 * Form to add a symptom to a consultation, with the 999 warning for emergency symptoms.
 *
 */
@Component({
  selector: 'app-symptom-form',
  imports: [ReactiveFormsModule],
  templateUrl: './symptom-form.html',
  styleUrl: './symptom-form.css'
})
export class SymptomForm {
  /**
   *
   * IN: which consultation this form belongs to (given by the parent).
   *
   */
  @Input({ required: true }) consultationId: string = '';

  /**
   *
   * OUT: tells the parent "a symptom was added" (with the API's answer).
   *
   */
  @Output() symptomAdded = new EventEmitter<any>();

  /**
   *
   * IN: the symptoms this appointment already has (to stop duplicates).
   *
   */
  @Input() existingSymptoms: any[] = [];

  /**
   *
   * OUR OWN VALIDATOR - an error if this symptom is already on the appointment
   * (an arrow function so "this" still means this component).
   *
   */
  noDuplicate = (control: AbstractControl): ValidationErrors | null => {
    const name = (control.value || '').trim().toLowerCase();
    const alreadyThere = this.existingSymptoms.some(
      (symptom: any) => symptom.name.toLowerCase() == name
    );
    return alreadyThere ? { duplicate: true } : null;
  };

  /**
   *
   * The symptom form: name, severity (1-10) and how many days.
   *
   */
  symptomForm: any;

  /**
   *
   * True while a request is being sent, so the button is disabled and cannot be pressed twice.
   *
   */
  saving: boolean = false;

  /**
   *
   * Success message shown after the symptom has been added.
   *
   */
  successMessage: string = '';

  /**
   *
   * Error message shown when the API call fails (empty means no error).
   *
   */
  errorMessage: string = '';

  /**
   *
   * Safety warning from the API (e.g. call 999) shown after saving.
   *
   */
  warning: string = '';

  /**
   *
   * Suggestions shown while typing (the user can still type anything).
   *
   */
  suggestions = ['Headache', 'Fever', 'Cough', 'Sore throat', 'Rash', 'Back pain',
                 'Low mood', 'Anxiety', 'Chest pain', 'Difficulty breathing'];

  /**
   *
   * Gets the form builder and the API service.
   *
   */
  constructor(private formBuilder: FormBuilder, private telemedApi: TelemedApi) {}

  /**
   *
   * Builds the form, including our noDuplicate validator.
   *
   */
  ngOnInit() {
    // FE15: FormBuilder - [starting value, validators]
    this.symptomForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.maxLength(60), this.noDuplicate]],
      severity: [5, [Validators.required, Validators.min(1), Validators.max(10)]],
      duration_days: [1, [Validators.required, Validators.min(1), Validators.max(365)]]
    });
  }

  /**
   *
   * FE15: true when a field is wrong AND the user has touched it.
   *
   * @param control The form control to check.
   *
   */
  isInvalid(control: string) {
    return this.symptomForm.controls[control].invalid &&
           this.symptomForm.controls[control].touched;
  }

  /**
   *
   * 1-3 Mild, 4-7 Moderate, 8-10 Severe.
   *
   */
  severityWord() {
    const severity = this.symptomForm.value.severity;
    if (severity >= 8) return 'Severe';
    if (severity >= 4) return 'Moderate';
    return 'Mild';
  }

  /**
   *
   * Adds the symptom (POST) and tells the parent it was added.
   *
   */
  onSubmit() {
    if (this.symptomForm.invalid) {
      this.symptomForm.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.successMessage = '';
    this.errorMessage = '';
    this.warning = '';

    this.telemedApi.addSymptom(this.consultationId, this.symptomForm.value).subscribe({
      next: (response) => {
        this.saving = false;
        this.successMessage = 'Symptom added. Urgency is now ' + response.urgency_level + '.';
        if (response.warning) {
          this.warning = response.warning;     // the API's 999 message
        }
        this.symptomAdded.emit(response);      // tell the parent page
        // FE15: reset the form (back to the starting values)
        this.symptomForm.reset({ name: '', severity: 5, duration_days: 1 });
      },
      error: (error) => {
        this.saving = false;
        // show the API's own message if it sent one
        this.errorMessage = error.error?.error || "Sorry, we couldn't add that symptom. Please try again.";
      }
    });
  }
}