import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { TelemedApi } from '../../services/telemed-api';
import { Auth } from '../../services/auth';
import { toIsoDate } from '../../shared/booking-options';
import { CountUp } from '../../directives/count-up';

// What a DOCTOR sees on the home page (instead of the patient marketing page).
// Everything comes from the API - the token makes the API return ONLY this doctor's appointments.
@Component({
  selector: 'app-doctor-dashboard',
  imports: [RouterModule, DatePipe, CountUp],
  templateUrl: './doctor-dashboard.html',
  styleUrl: './doctor-dashboard.css'
})
export class DoctorDashboard implements OnInit {
  weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  today = toIsoDate(new Date());
  yesterday = toIsoDate(new Date(Date.now() - 24 * 60 * 60 * 1000));
  now = new Date();

  todays: any[] = [];       // today's appointments (all statuses except cancelled)
  upcoming: any[] = [];     // booked from today onwards
  weekCount: number = 0;    // appointments this week (Mon-Sun)
  toReview: any[] = [];     // past appointments still "booked" = notes not written yet
  doctor: any = null;       // my own record (working days, clinic)

  loading: boolean = true;
  errorMessage: string = '';

  constructor(private telemedApi: TelemedApi, protected auth: Auth) {}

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
      doctors: this.telemedApi.getDoctors()
    }).subscribe({
      next: (result) => {
        this.todays = this.sortByTime(result.today.filter(a => a.appointment.status != 'cancelled'));
        this.weekCount = result.week.filter(a => a.appointment.status != 'cancelled').length;
        this.upcoming = this.sortByTime(result.upcoming);
        this.toReview = result.review;
        this.doctor = result.doctors.find(d => d.doctor_id == this.auth.user()?.doctor_id) || null;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = "Sorry, we couldn't load your dashboard. Please check the API is running.";
        this.loading = false;
      }
    });
  }

  // "2026-12-04" + "09:30" sorts in time order
  sortByTime(list: any[]) {
    return [...list].sort((a, b) =>
      (a.appointment.date + a.appointment.time_slot).localeCompare(b.appointment.date + b.appointment.time_slot));
  }

  startOfWeek() {
    const date = new Date();
    const day = (date.getDay() + 6) % 7;      // Monday = 0 ... Sunday = 6
    date.setDate(date.getDate() - day);
    return date;
  }

  greeting() {
    const hour = this.now.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }

  // "drwilson" -> "Dr Wilson" (the real name from the API is used when we have it)
  doctorName() {
    if (this.doctor) {
      return this.doctor.name;
    }
    const username: string = this.auth.user()?.user || '';
    const rest = username.replace(/^dr/i, '');
    return 'Dr ' + rest.charAt(0).toUpperCase() + rest.slice(1);
  }

  completedToday() {
    return this.todays.filter(a => a.appointment.status == 'completed').length;
  }

  // the next booked appointment from now on
  nextAppointment() {
    const nowTime = this.now.toTimeString().substring(0, 5);     // "14:05"
    return this.upcoming.find(a =>
      a.appointment.date > this.today || a.appointment.time_slot >= nowTime) || null;
  }

  // "Mark O'Neill" -> "MO"
  initials(name: string) {
    return (name || '?').split(' ').map(word => word.charAt(0)).join('').substring(0, 2).toUpperCase();
  }

  // a short preview of what the patient wrote
  symptomPreview(appointment: any) {
    const symptoms = appointment.symptoms || [];
    if (symptoms.length == 0) {
      return 'No symptoms added yet';
    }
    return symptoms.map((s: any) => s.name).join(', ');
  }

  // the word shown in each row's status chip
  statusLabel(appointment: any) {
    if (appointment.appointment.status == 'completed') return 'Completed';
    if (appointment == this.nextAppointment()) return 'Next';
    return 'Upcoming';
  }

  worksOn(day: string) {
    return !!this.doctor && this.doctor.available_days.includes(day);
  }
}
