import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { TelemedApi } from '../../services/telemed-api';
import { Auth } from '../../services/auth';
import { toIsoDate } from '../../shared/booking-options';
import { CountUp } from '../../directives/count-up';

/**
 * What a DOCTOR sees on the home page (instead of the patient marketing page).
 * Everything comes from the API - the token makes the API return ONLY this doctor's appointments.
 */
@Component({
  selector: 'app-doctor-dashboard',
  imports: [RouterModule, DatePipe, CountUp],
  templateUrl: './doctor-dashboard.html',
  styleUrl: './doctor-dashboard.css'
})
export class DoctorDashboard implements OnInit {
  /** Week days. */
  weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  /** Today. */
  today = toIsoDate(new Date());
  /** Yesterday. */
  yesterday = toIsoDate(new Date(Date.now() - 24 * 60 * 60 * 1000));
  /** Now. */
  now = new Date();

  /** Todays. */
  todays: any[] = [];       // today's appointments (all statuses except cancelled)
  /** Upcoming. */
  upcoming: any[] = [];     // booked from today onwards
  /** Week count. */
  weekCount: number = 0;    // appointments this week (Mon-Sun)
  /** To review. */
  toReview: any[] = [];     // past appointments still "booked" = notes not written yet
  /** Doctor. */
  doctor: any = null;       // my own record (working days, clinic)

  /** Loading. */
  loading: boolean = true;
  /** Error message. */
  errorMessage: string = '';

  /** Angular injects the services this class uses. */
  constructor(private telemedApi: TelemedApi, protected auth: Auth) {}

  /** Angular lifecycle hook (ngOnInit). */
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
   * "2026-12-04" + "09:30" sorts in time order
   */
  sortByTime(list: any[]) {
    return [...list].sort((a, b) =>
      (a.appointment.date + a.appointment.time_slot).localeCompare(b.appointment.date + b.appointment.time_slot));
  }

  /** Start of week. */
  startOfWeek() {
    const date = new Date();
    const day = (date.getDay() + 6) % 7;      // Monday = 0 ... Sunday = 6
    date.setDate(date.getDate() - day);
    return date;
  }

  /** Greeting. */
  greeting() {
    const hour = this.now.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }

  /**
   * "drwilson" -> "Dr Wilson" (the real name from the API is used when we have it)
   */
  doctorName() {
    if (this.doctor) {
      return this.doctor.name;
    }
    const username: string = this.auth.user()?.user || '';
    const rest = username.replace(/^dr/i, '');
    return 'Dr ' + rest.charAt(0).toUpperCase() + rest.slice(1);
  }

  /** Completed today. */
  completedToday() {
    return this.todays.filter(a => a.appointment.status == 'completed').length;
  }

  /**
   * the next booked appointment from now on
   */
  nextAppointment() {
    const nowTime = this.now.toTimeString().substring(0, 5);     // "14:05"
    return this.upcoming.find(a =>
      a.appointment.date > this.today || a.appointment.time_slot >= nowTime) || null;
  }

  /**
   * "Mark O'Neill" -> "MO"
   */
  initials(name: string) {
    return (name || '?').split(' ').map(word => word.charAt(0)).join('').substring(0, 2).toUpperCase();
  }

  /**
   * a short preview of what the patient wrote
   */
  symptomPreview(appointment: any) {
    const symptoms = appointment.symptoms || [];
    if (symptoms.length == 0) {
      return 'No symptoms added yet';
    }
    return symptoms.map((s: any) => s.name).join(', ');
  }

  /**
   * the word shown in each row's status chip
   */
  statusLabel(appointment: any) {
    if (appointment.appointment.status == 'completed') return 'Completed';
    if (appointment == this.nextAppointment()) return 'Next';
    return 'Upcoming';
  }

  /**
   * ===== MY PATIENTS (history) =====
   */
  patients: any[] = [];
  /** Patient search. */
  patientSearch: string = '';
  /** Open patient. */
  openPatient: string | null = null;      // whose history is open

  /**
   * one entry per patient (by email): their visits newest first + quick facts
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

  /** Filtered patients. */
  filteredPatients() {
    const search = this.patientSearch.trim().toLowerCase();
    return this.patients.filter(p => !search || p.name.toLowerCase().includes(search));
  }

  /** Toggle patient. */
  togglePatient(key: string) {
    this.openPatient = this.openPatient == key ? null : key;
  }

  /**
   * booked appointments AFTER today (for the "Coming up" list)
   */
  comingUp() {
    return this.upcoming.filter(a => a.appointment.date > this.today).slice(0, 5);
  }

  /**
   * appointments per weekday this week, for the small bar chart (Mon..Sun)
   */
  weekBars: number[] = [0, 0, 0, 0, 0, 0, 0];

  /** Max week bar. */
  maxWeekBar() {
    return Math.max(...this.weekBars, 1);
  }

  /** Works on. */
  worksOn(day: string) {
    return !!this.doctor && this.doctor.available_days.includes(day);
  }
}
