import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TelemedApi } from '../../services/telemed-api';
import { Auth } from '../../services/auth';
import { TIME_SLOTS, futureDate, toIsoDate } from '../../shared/booking-options';

/**
 *
 * Reschedule, cancel (PUT) and delete (DELETE) buttons for one appointment.
 *
 */
@Component({
  selector: 'app-appointment-actions',
  imports: [ReactiveFormsModule],
  templateUrl: './appointment-actions.html',
  styleUrl: './appointment-actions.css'
})
export class AppointmentActions {
  /**
   *
   * IN: the whole appointment.
   *
   */
  @Input({ required: true }) appointment: any;

  /**
   *
   * OUT: tell the parent it was deleted (so it can remove it from the list).
   *
   */
  @Output() deleted = new EventEmitter<string>();

  /**
   *
   * Which box is open: reschedule, cancel or delete ('' means none).
   *
   */
  mode: '' | 'reschedule' | 'cancel' | 'delete' = '';

  /**
   *
   * The half-hour appointment times, from 09:00 to 16:30.
   *
   */
  timeSlots = TIME_SLOTS;

  /**
   *
   * Tomorrow's date as YYYY-MM-DD - the earliest date that can be chosen.
   *
   */
  tomorrow = toIsoDate(new Date(Date.now() + 24 * 60 * 60 * 1000));

  /**
   *
   * The reschedule form: new date, time and video/phone.
   *
   */
  rescheduleForm: any;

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
   * Gets the form builder, the API service and the logged-in user.
   *
   */
  constructor(private formBuilder: FormBuilder,
              private telemedApi: TelemedApi,
              protected auth: Auth) {}

  /**
   *
   * Builds the reschedule form, filled in with the appointment's current details.
   *
   */
  ngOnInit() {
    // start with the appointment's current values
    const current = this.appointment.appointment;
    this.rescheduleForm = this.formBuilder.group({
      date: [current.date, [Validators.required, futureDate]],    // our custom validator
      time_slot: [current.time_slot, Validators.required],
      type: [current.type, Validators.required]
    });
  }

  /**
   *
   * Patients and admins can change booked/pending appointments.
   *
   */
  canChange() {
    const status = this.appointment.appointment.status;
    return this.auth.user()?.role != 'doctor' && (status == 'booked' || status == 'pending');
  }

  /**
   *
   * True if the logged-in user is an admin (only admins can delete).
   *
   */
  isAdmin() {
    return this.auth.user()?.role == 'admin';
  }

  /**
   *
   * Opens one of the boxes (or closes them all) and clears old messages.
   *
   * @param mode Which box to open.
   *
   */
  open(mode: '' | 'reschedule' | 'cancel' | 'delete') {
    this.mode = mode;
    this.message = '';
    this.errorMessage = '';
  }

  /**
   *
   * Checks whether a form field should show its error message (it is invalid and has been touched).
   *
   * @param control The form control to check.
   *
   */
  isInvalid(control: string) {
    return this.rescheduleForm.controls[control].invalid &&
           this.rescheduleForm.controls[control].touched;
  }

  /**
   *
   * PUT { date, time_slot, type }.
   *
   */
  saveReschedule() {
    if (this.rescheduleForm.invalid) {
      this.rescheduleForm.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.telemedApi.updateConsultation(this.appointment._id, this.rescheduleForm.value).subscribe({
      next: () => {
        // update the card on screen straight away
        Object.assign(this.appointment.appointment, this.rescheduleForm.value);
        this.finished('Appointment moved.');
      },
      error: (error) => this.failed(error)
    });
  }

  /**
   *
   * PUT { status: 'cancelled' }.
   *
   */
  confirmCancel() {
    this.saving = true;
    this.telemedApi.updateConsultation(this.appointment._id, { status: 'cancelled' }).subscribe({
      next: () => {
        this.appointment.appointment.status = 'cancelled';
        this.finished('Appointment cancelled.');
      },
      error: (error) => this.failed(error)
    });
  }

  /**
   *
   * DELETE (admin only).
   *
   */
  confirmDelete() {
    this.saving = true;
    this.telemedApi.deleteConsultation(this.appointment._id).subscribe({
      next: () => {
        this.saving = false;
        this.deleted.emit(this.appointment._id);
      },
      error: (error) => this.failed(error)
    });
  }

  /**
   *
   * Shows the success message after a request worked and closes the open form.
   *
   * @param message The message to show.
   *
   */
  private finished(message: string) {
    this.saving = false;
    this.mode = '';
    this.message = message;
  }

  /**
   *
   * Shows the API's error message after a request failed.
   *
   * @param error The error returned by the API.
   *
   */
  private failed(error: any) {
    this.saving = false;
    this.errorMessage = error.error?.error || error.error?.message ||
                        'Sorry, something went wrong. Please try again.';
  }
}