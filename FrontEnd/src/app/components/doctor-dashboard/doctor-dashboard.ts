import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { TelemedApi } from '../../services/telemed-api';
import { Auth } from '../../services/auth';
import { toIsoDate } from '../../shared/booking-options';
import { CountUp } from '../../directives/count-up';

/**
 *
 * What a DOCTOR sees on the home page (instead of the patient marketing page).
 * Everything comes from the API - the token makes the API return ONLY this doctor's appointments.
 *
 */
@Component({
  selector: 'app-doctor-dashboard',
  imports: [RouterModule, DatePipe, CountUp],
  templateUrl: './doctor-dashboard.html',
  styleUrl: './doctor-dashboard.css'
})
export class DoctorDashboard implements OnInit {
  /**
   *
   * The days of the week in order, used for the working-day buttons.
   *
   */
  weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  /**
   *
   * Today's date as YYYY-MM-DD, the format the API uses.
   *
   */
  today = toIsoDate(new Date());

  /**
   *
   * Yesterday's date as YYYY-MM-DD.
   *
   */
  yesterday = toIsoDate(new Date(Date.now() - 24 * 60 * 60 * 1000));

  /**
   *
   * The time the page was opened (for the greeting and the next appointment).
   *
   */
  now = new Date();

  /**
   *
   * Today's appointments, apart from cancelled ones.
   *
   */
  todays: any[] = [];

  /**
   *
   * Booked appointments from today onwards, soonest first.
   *
   */
  upcoming: any[] = [];

  /**
   *
   * How many appointments there are this week (Monday to Sunday).
   *
   */
  weekCount: number = 0;

  /**
   *
   * Past appointments still marked booked - the doctor has not written notes yet.
   *
   */
  toReview: any[] = [];

  /**
   *
   * The doctor's own record (working days, clinic).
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
   * Loads everything for the dashboard in one go with forkJoin.
   *
   */
  ngOnInit() {
    const monday = this.startOfWeek();
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    // forkJoin = 5 requests at the SAME time, one answer when all are back
    // each uses querystring filters on GET /consultations
    forkJoin({
      today: this.telemedApi.getConsultations(1, 50, { date_from: this.today, date_to: this.today }),
      week: this.telemedApi.getConsultations(1, 50, { date_from: toIsoDate(monday), date_to: toIsoDate(sunday) }),
      upcoming: this.telemedApi.getConsultations(1, 50, { status: 'booked', date_from: this.today }),
      review: this.telemedApi.getConsultations(1, 50, { status: 'booked', date_to: this.yesterday }),
      doctors: this.telemedApi.getDoctors(),
      all: this.telemedApi.getConsultations(1, 50)      // my latest 50, for "My patients"
    }).subscribe({
      next: (result) => {
        this.todays = this.sortByTime(result.today.filter(a => a.appointment.status != 'cancelled'));
        const thisWeek = result.week.filter(a => a.appointment.status != 'cancelled');
        this.weekCount = thisWeek.length;
        // count per weekday: getDay() 0 = Sunday, so (day + 6) % 7 makes Monday 0
        this.weekBars = [0, 0, 0, 0, 0, 0, 0];
        for (const a of thisWeek) {
          this.weekBars[(new Date(a.appointment.date).getDay() + 6) % 7]++;
        }
        this.upcoming = this.sortByTime(result.upcoming);
        this.toReview = result.review;
        this.doctor = result.doctors.find(d => d.doctor_id == this.auth.user()?.doctor_id) || null;
        this.patients = this.groupByPatient(result.all);
        this.loading = false;
      },
      error: () => {
        this.errorMessage = "Sorry, we couldn't load your dashboard. Please check the API is running.";
        this.loading = false;
      }
    });
  }

  /**
   *
   * "2026-12-04" + "09:30" sorts in time order.
   *
   * @param list The appointments to sort.
   *
   */
  sortByTime(list: any[]) {
    return [...list].sort((a, b) =>
      (a.appointment.date + a.appointment.time_slot).localeCompare(b.appointment.date + b.appointment.time_slot));
  }

  /**
   *
   * Finds the Monday of the current week.
   *
   */
  startOfWeek() {
    const date = new Date();
    const day = (date.getDay() + 6) % 7;      // Monday = 0 ... Sunday = 6
    date.setDate(date.getDate() - day);
    return date;
  }

  /**
   *
   * Good morning, afternoon or evening, depending on the time.
   *
   */
  greeting() {
    const hour = this.now.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }

  /**
   *
   * "drwilson" -> "Dr Wilson" (the real name from the API is used when we have it).
   *
   */
  doctorName() {
    if (this.doctor) {
      return this.doctor.name;
    }
    const username: string = this.auth.user()?.user || '';
    const rest = username.replace(/^dr/i, '');
    return 'Dr ' + rest.charAt(0).toUpperCase() + rest.slice(1);
  }

  /**
   *
   * How many of today's appointments are completed.
   *
   */
  completedToday() {
    return this.todays.filter(a => a.appointment.status == 'completed').length;
  }

  /**
   *
   * The next booked appointment from now on.
   *
   */
  nextAppointment() {
    const nowTime = this.now.toTimeString().substring(0, 5);     // "14:05"
    return this.upcoming.find(a =>
      a.appointment.date > this.today || a.appointment.time_slot >= nowTime) || null;
  }

  /**
   *
   * "Mark O'Neill" -> "MO".
   *
   * @param name The patient's name.
   *
   */
  initials(name: string) {
    return (name || '?').split(' ').map(word => word.charAt(0)).join('').substring(0, 2).toUpperCase();
  }

  /**
   *
   * A short preview of what the patient wrote.
   *
   * @param appointment An appointment from the API.
   *
   */
  symptomPreview(appointment: any) {
    const symptoms = appointment.symptoms || [];
    if (symptoms.length == 0) {
      return 'No symptoms added yet';
    }
    return symptoms.map((s: any) => s.name).join(', ');
  }

  /**
   *
   * The word shown in each row's status chip.
   *
   * @param appointment An appointment from the API.
   *
   */
  statusLabel(appointment: any) {
    if (appointment.appointment.status == 'completed') return 'Completed';
    if (appointment == this.nextAppointment()) return 'Next';
    return 'Upcoming';
  }

  // ===== MY PATIENTS (history) =====

  /**
   *
   * One entry per patient, with all their visits to this doctor (newest first).
   *
   */
  patients: any[] = [];

  /**
   *
   * Text typed in the patient search box.
   *
   */
  patientSearch: string = '';

  /**
   *
   * The patient whose history is open (null means none).
   *
   */
  openPatient: string | null = null;

  /**
   *
   * One entry per patient (by email): their visits newest first + quick facts.
   *
   * @param consultations The doctor's consultations from the API.
   *
   */
  groupByPatient(consultations: any[]) {
    const groups: any = {};
    for (const c of consultations) {
      const email = c.patient?.contact?.email || '';
      const key = (email || c.patient?.name || '?').toLowerCase();
      if (!groups[key]) {
        groups[key] = { key: key, name: c.patient?.name || 'Unknown', email: email, visits: [] };
      }
      groups[key].visits.push(c);
    }
    return Object.values(groups).map((p: any) => {
      p.visits = this.sortByTime(p.visits).reverse();                 // newest first
      p.past = p.visits.filter((v: any) => v.appointment.date < this.today || v.appointment.status == 'completed');
      p.lastVisit = p.past[0] || null;
      p.lastDiagnosis = p.visits.find((v: any) => v.consultation_notes?.diagnosis)?.consultation_notes.diagnosis || '';
      p.next = [...p.visits].reverse().find((v: any) => v.appointment.status == 'booked' && v.appointment.date >= this.today) || null;
      return p;
    }).sort((a: any, b: any) => a.name.localeCompare(b.name));
  }

  /**
   *
   * The patients whose name matches the search box.
   *
   */
  filteredPatients() {
    const search = this.patientSearch.trim().toLowerCase();
    return this.patients.filter(p => !search || p.name.toLowerCase().includes(search));
  }

  /**
   *
   * Opens a patient's history, or closes it if it is already open.
   *
   * @param key The patient's key (their email).
   *
   */
  togglePatient(key: string) {
    this.openPatient = this.openPatient == key ? null : key;
  }

  /**
   *
   * Booked appointments AFTER today (for the "Coming up" list).
   *
   */
  comingUp() {
    return this.upcoming.filter(a => a.appointment.date > this.today).slice(0, 5);
  }

  /**
   *
   * Appointments per weekday this week, for the small bar chart (Mon..Sun).
   *
   */
  weekBars: number[] = [0, 0, 0, 0, 0, 0, 0];

  /**
   *
   * The biggest day this week, so the tallest bar is 100% high.
   *
   */
  maxWeekBar() {
    return Math.max(...this.weekBars, 1);
  }

  /**
   *
   * True if the doctor works on this day.
   *
   * @param day A day, e.g. "Mon".
   *
   */
  worksOn(day: string) {
    return !!this.doctor && this.doctor.available_days.includes(day);
  }
}
