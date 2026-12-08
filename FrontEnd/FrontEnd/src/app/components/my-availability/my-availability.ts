import { Component } from '@angular/core';
import { TelemedApi } from '../../services/telemed-api';
import { Auth } from '../../services/auth';

/**
 *
 * Doctor's working days and whether they take new patients (PUT /doctors/availability).
 *
 */
@Component({
  selector: 'app-my-availability',
  imports: [],
  templateUrl: './my-availability.html',
  styleUrl: './my-availability.css'
})
export class MyAvailability {
  /**
   *
   * The days of the week in order, used for the working-day buttons.
   *
   */
  weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  /**
   *
   * The doctor loaded from the API (null until it arrives).
   *
   */
  doctor: any = null;

  /**
   *
   * The working days currently ticked in the form.
   *
   */
  selectedDays: string[] = [];

  /**
   *
   * 'true' or 'false': whether the doctor takes new patients.
   *
   */
  accepting: string = 'true';

  /**
   *
   * True while the data is loading from the API, so a spinner can be shown.
   *
   */
  loading: boolean = true;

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
   * Gets the API service and the logged-in doctor.
   *
   */
  constructor(private telemedApi: TelemedApi, protected auth: Auth) {}

  /**
   *
   * Finds the logged-in doctor's record (using doctor_id from the token).
   *
   */
  ngOnInit() {
    // find MY doctor record - the token tells us my doctor_id (e.g. D101)
    this.telemedApi.getDoctors().subscribe({
      next: (doctors) => {
        this.doctor = doctors.find(d => d.doctor_id == this.auth.user().doctor_id);
        if (this.doctor) {
          this.selectedDays = [...this.doctor.available_days];
          this.accepting = String(this.doctor.accepting_patients);
        } else {
          this.errorMessage = "We couldn't find your doctor profile.";
        }
        this.loading = false;
      },
      error: () => {
        this.errorMessage = "Sorry, we couldn't load your details.";
        this.loading = false;
      }
    });
  }

  /**
   *
   * Ticks a working day, or unticks it if it was already ticked.
   *
   * @param day A day, e.g. "Mon".
   *
   */
  toggleDay(day: string) {
    this.message = '';
    this.selectedDays = this.selectedDays.includes(day)
      ? this.selectedDays.filter(d => d != day)
      : [...this.selectedDays, day];
  }

  /**
   *
   * Saves the working days and accepting choice (PUT /doctors/availability).
   *
   */
  save() {
    this.message = '';
    this.errorMessage = '';
    if (this.selectedDays.length == 0) {
      this.errorMessage = 'Please choose at least one working day.';
      return;
    }

    this.saving = true;
    const changes = {
      available_days: this.weekDays.filter(d => this.selectedDays.includes(d)).join(','),   // "Mon,Wed,Fri"
      accepting_patients: this.accepting
    };

    this.telemedApi.updateAvailability(changes).subscribe({
      next: (response) => {
        this.saving = false;
        this.doctor.available_days = response.available_days;
        this.doctor.accepting_patients = response.accepting_patients;
        this.message = 'Saved. You now work on ' + response.available_days.join(', ') +
                       (response.accepting_patients ? ' and are accepting new patients.'
                                                    : ' and are not accepting new patients.');
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error.error?.error || error.error?.message ||
                            "Sorry, we couldn't save your changes.";
      }
    });
  }
}