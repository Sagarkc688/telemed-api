import { Component } from '@angular/core';
import { TelemedApi } from '../../services/telemed-api';
import { Auth } from '../../services/auth';

/**
 * Doctor's working days and whether they take new patients (PUT /doctors/availability).
 */
@Component({
  selector: 'app-my-availability',
  imports: [],
  templateUrl: './my-availability.html',
  styleUrl: './my-availability.css'
})
export class MyAvailability {
  /** Week days. */
  weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  /** Doctor. */
  doctor: any = null;
  /** Selected days. */
  selectedDays: string[] = [];
  /** Accepting. */
  accepting: string = 'true';

  /** Loading. */
  loading: boolean = true;
  /** Saving. */
  saving: boolean = false;
  /** Message. */
  message: string = '';
  /** Error message. */
  errorMessage: string = '';

  /** Angular injects the services this class uses. */
  constructor(private telemedApi: TelemedApi, protected auth: Auth) {}

  /** Angular lifecycle hook (ngOnInit). */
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

  /** Toggle day. */
  toggleDay(day: string) {
    this.message = '';
    this.selectedDays = this.selectedDays.includes(day)
      ? this.selectedDays.filter(d => d != day)
      : [...this.selectedDays, day];
  }

  /** Save. */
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