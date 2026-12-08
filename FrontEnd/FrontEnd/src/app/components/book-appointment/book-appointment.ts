import { Component } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { switchMap, catchError, of } from 'rxjs';
import { TelemedApi } from '../../services/telemed-api';
import { DoctorData } from '../../services/doctor-data';
import { Auth } from '../../services/auth';
import { TIME_SLOTS, nextWorkingDates, toIsoDate } from '../../shared/booking-options';

/**
 *
 * Booking page: choose video or phone, a working day and a time, then POST /consultations. Shows your history with the doctor.
 *
 */
@Component({
  selector: 'app-book-appointment',
  imports: [RouterModule, ReactiveFormsModule, DatePipe, TitleCasePipe],
  templateUrl: './book-appointment.html',
  styleUrl: './book-appointment.css'
})
export class BookAppointment {
  /**
   *
   * The doctor loaded from the API (null until it arrives).
   *
   */
  doctor: any = null;

  /**
   *
   * True while the data is loading from the API, so a spinner can be shown.
   *
   */
  loading: boolean = true;

  /**
   *
   * True if the API answered 404 because the doctor does not exist.
   *
   */
  notFound: boolean = false;

  /**
   *
   * True while a request is being sent, so the button is disabled and cannot be pressed twice.
   *
   */
  saving: boolean = false;

  /**
   *
   * True after the booking worked, to show the success message.
   *
   */
  booked: boolean = false;

  /**
   *
   * Error message shown when the API call fails (empty means no error).
   *
   */
  errorMessage: string = '';

  /**
   *
   * The next days this doctor works, as buttons to pick from.
   *
   */
  dates: { iso: string, date: Date }[] = [];

  /**
   *
   * My consultations with this doctor, newest first (patients only).
   *
   */
  history: any[] = [];

  /**
   *
   * True once my history has loaded, so 'First appointment' never shows by mistake.
   *
   */
  historyLoaded: boolean = false;

  /**
   *
   * Today's date as YYYY-MM-DD, the format the API uses.
   *
   */
  today = toIsoDate(new Date());

  /**
   *
   * The half-hour appointment times, from 09:00 to 16:30.
   *
   */
  timeSlots = TIME_SLOTS;

  /**
   *
   * The booking form: type, date, time slot and name.
   *
   */
  bookingForm: any;

  /**
   *
   * Gets the services and the doctor id from the URL.
   *
   */
  constructor(private formBuilder: FormBuilder,
              private telemedApi: TelemedApi,
              protected doctorData: DoctorData,
              protected auth: Auth,
              private route: ActivatedRoute) {}

  /**
   *
   * Builds the booking form and loads the doctor, their working days and my history with them.
   *
   */
  ngOnInit() {
    this.bookingForm = this.formBuilder.group({
      type: ['video', Validators.required],
      date: ['', Validators.required],
      time_slot: ['', Validators.required],
      patient_name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]]
    });

    // load the doctor from the API (by MongoDB _id in the URL)
    this.route.paramMap.pipe(
      switchMap(params =>
        this.telemedApi.getDoctor(params.get('id') || '').pipe(
          catchError(() => {
            this.notFound = true;
            return of(null);
          })
        )
      )
    ).subscribe(doctor => {
      this.doctor = doctor;
      this.loading = false;
      if (doctor) {
        // only the days this doctor works
        this.dates = nextWorkingDates(doctor.available_days)
                       .map(date => ({ iso: toIsoDate(date), date: date }));
        this.loadHistory();
      }
    });
  }

  /**
   *
   * A logged-in PATIENT: find my past + upcoming appointments with this doctor
   * (the API only returns my own consultations, so we just keep this doctor's ones).
   *
   */
  loadHistory() {
    if (this.auth.user()?.role != 'patient') {
      return;
    }
    this.telemedApi.getConsultations(1, 50).subscribe({
      next: (data) => {
        this.history = data
          .filter(c => c.doctor?.doctor_id == this.doctor.doctor_id)
          .sort((a, b) => (b.appointment.date + b.appointment.time_slot)
                            .localeCompare(a.appointment.date + a.appointment.time_slot));
        // fill in my name from my last booking, so I don't type it again
        const lastName = data[0]?.patient?.name;
        if (lastName && !this.bookingForm.value.patient_name) {
          this.bookingForm.patchValue({ patient_name: lastName });
        }
        this.historyLoaded = true;
      },
      error: () => this.history = []
    });
  }

  /**
   *
   * REMINDER: booked appointments with this doctor that are still to come (soonest first).
   *
   */
  upcoming() {
    return this.history
      .filter(c => c.appointment.status == 'booked' && c.appointment.date >= this.today)
      .reverse();
  }

  /**
   *
   * Past visits (everything that isn't still to come).
   *
   */
  pastVisits() {
    return this.history.filter(c => !(c.appointment.status == 'booked' && c.appointment.date >= this.today));
  }

  /**
   *
   * Checks whether a form field should show its error message (it is invalid and has been touched).
   *
   * @param control The form control to check.
   *
   */
  isInvalid(control: string) {
    return this.bookingForm.controls[control].invalid &&
           this.bookingForm.controls[control].touched;
  }

  /**
   *
   * Sends the booking to the API (POST /consultations) and shows the result.
   *
   */
  onSubmit() {
    if (this.bookingForm.invalid) {
      this.bookingForm.markAllAsTouched();
      return;
    }

    this.saving = true;
    this.errorMessage = '';

    // the form values + the doctor + the email from the login token
    // (the email MUST match the token so the patient can see it in "My appointments")
    const booking = {
      ...this.bookingForm.value,
      doctor_id: this.doctor.doctor_id,
      patient_email: this.auth.user().email
    };

    this.telemedApi.bookConsultation(booking).subscribe({
      next: () => {
        this.saving = false;
        this.booked = true;
      },
      error: (error) => {
        this.saving = false;
        this.errorMessage = error.error?.error || error.error?.message ||
                            "Sorry, we couldn't book that. Please try again.";
      }
    });
  }
}