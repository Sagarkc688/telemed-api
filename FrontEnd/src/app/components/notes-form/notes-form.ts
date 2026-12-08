import { Component, Input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TelemedApi } from '../../services/telemed-api';
import { futureDate, toIsoDate } from '../../shared/booking-options';

/**
 * Doctor's notes form: diagnosis, notes and follow-up date; saving completes the appointment.
 */
@Component({
  selector: 'app-notes-form',
  imports: [ReactiveFormsModule],
  templateUrl: './notes-form.html',
  styleUrl: './notes-form.css'
})
export class NotesForm {
  /**
   * IN: the whole appointment (we update it on screen after saving)
   */
  @Input({ required: true }) appointment: any;

  /** Open. */
  open: boolean = false;
  /** Notes form. */
  notesForm: any;
  /** Saving. */
  saving: boolean = false;
  /** Message. */
  message: string = '';
  /** Error message. */
  errorMessage: string = '';
  /** Tomorrow. */
  tomorrow = toIsoDate(new Date(Date.now() + 24 * 60 * 60 * 1000));

  /** Angular injects the services this class uses. */
  constructor(private formBuilder: FormBuilder, private telemedApi: TelemedApi) {}

  /** Angular lifecycle hook (ngOnInit). */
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

  /** Is invalid. */
  isInvalid(control: string) {
    return this.notesForm.controls[control].invalid &&
           this.notesForm.controls[control].touched;
  }

  /** Save. */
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