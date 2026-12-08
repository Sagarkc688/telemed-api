import { Component, Input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TelemedApi } from '../../services/telemed-api';
import { futureDate, toIsoDate } from '../../shared/booking-options';

/**
 *
 * Doctor's notes form: diagnosis, notes and follow-up date; saving completes the appointment.
 *
 */
@Component({
  selector: 'app-notes-form',
  imports: [ReactiveFormsModule],
  templateUrl: './notes-form.html',
  styleUrl: './notes-form.css'
})
export class NotesForm {
  /**
   *
   * IN: the whole appointment (we update it on screen after saving).
   *
   */
  @Input({ required: true }) appointment: any;

  /**
   *
   * True when the notes form is open.
   *
   */
  open: boolean = false;

  /**
   *
   * The doctor's notes form: diagnosis, notes, urgency and follow-up date.
   *
   */
  notesForm: any;

  /**
   *
   * True while a request is being sent, so the button is disabled and cannot be pressed twice.
   *
   */
  saving: boolean = false;

  /**
   *
   * Success message shown after something has been saved.
   *
   */
  message: string = '';

  /**
   *
   * Error message shown when the API call fails (empty means no error).
   *
   */
  errorMessage: string = '';

  /**
   *
   * Tomorrow's date as YYYY-MM-DD - the earliest date that can be chosen.
   *
   */
  tomorrow = toIsoDate(new Date(Date.now() + 24 * 60 * 60 * 1000));

  /**
   *
   * Gets the form builder and the API service.
   *
   */
  constructor(private formBuilder: FormBuilder, private telemedApi: TelemedApi) {}

  /**
   *
   * Builds the form, filled in with any notes already written.
   *
   */
  ngOnInit() {
    // start with the notes already saved (if the doctor is updating them)
    const current = this.appointment.consultation_notes;
    this.notesForm = this.formBuilder.group({
      diagnosis: [current?.diagnosis || '', [Validators.required, Validators.maxLength(200)]],
      notes: [current?.notes || '', Validators.maxLength(1000)],
      follow_up_date: [current?.follow_up?.date || '', futureDate],   // our custom validator
      urgency_level: [this.appointment.urgency_level || 'low']
    });
  }

  /**
   *
   * Checks whether a form field should show its error message (it is invalid and has been touched).
   *
   * @param control The form control to check.
   *
   */
  isInvalid(control: string) {
    return this.notesForm.controls[control].invalid &&
           this.notesForm.controls[control].touched;
  }

  /**
   *
   * Saves the notes (PUT /notes), which also completes the appointment.
   *
   */
  save() {
    if (this.notesForm.invalid) {
      this.notesForm.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.errorMessage = '';
    const values = this.notesForm.value;

    this.telemedApi.addNotes(this.appointment._id, values).subscribe({
      next: () => {
        // update the card straight away - same object as the parent page
        this.appointment.consultation_notes = {
          diagnosis: values.diagnosis,
          notes: values.notes,
          follow_up: { required: !!values.follow_up_date, date: values.follow_up_date || null }
        };
        this.appointment.appointment.status = 'completed';
        this.appointment.urgency_level = values.urgency_level;

        this.saving = false;
        this.open = false;
        this.message = 'Notes saved. The appointment is now marked as completed.';
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error.error?.error || error.error?.message ||
                            "Sorry, we couldn't save the notes.";
      }
    });
  }
}