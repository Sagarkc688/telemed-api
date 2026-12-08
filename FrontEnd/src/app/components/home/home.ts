import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { TelemedApi } from '../../services/telemed-api';
import { Auth } from '../../services/auth';
import { toIsoDate } from '../../shared/booking-options';
import { Reveal } from '../../directives/reveal';
import { CountUp } from '../../directives/count-up';
import { DoctorDashboard } from '../doctor-dashboard/doctor-dashboard';

/**
 *
 * Home page: hero with quick doctor search, how it works, specialties and FAQs. Doctors see their dashboard here instead.
 *
 */
@Component({
  selector: 'app-home',
  imports: [RouterModule, DatePipe, Reveal, CountUp, DoctorDashboard],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home implements OnInit {
  /**
   *
   * Each specialty has a LINE icon (Bootstrap Icons) - no 3D pictures.
   *
   */
  specialties = [
    { name: 'General Practice', text: 'Everyday health problems',     icon: 'bi-heart-pulse',    tint: '#e3f0ff', colour: '#2563eb' },
    { name: 'Dermatology',      text: 'Skin, rashes and acne',        icon: 'bi-droplet',        tint: '#fde8ef', colour: '#be185d' },
    { name: 'Cardiology',       text: 'Heart and blood pressure',     icon: 'bi-heart',          tint: '#fdecec', colour: '#b91c1c' },
    { name: 'Paediatrics',      text: 'Babies, children and teens',   icon: 'bi-person-arms-up', tint: '#fff4db', colour: '#b45309' },
    { name: 'Mental Health',    text: 'Anxiety, low mood and stress', icon: 'bi-lightbulb',      tint: '#efe9fd', colour: '#6d28d9' },
    { name: 'Respiratory',      text: 'Asthma, coughs and breathing', icon: 'bi-lungs',          tint: '#e3f5f1', colour: '#0f766e' }
  ];

  /**
   *
   * The three "How it works" steps.
   *
   */
  steps = [
    { icon: 'bi-search', title: 'Choose a doctor',
      text: 'Filter by specialty and town, or find doctors near you.' },
    { icon: 'bi-calendar-check', title: 'Book a time',
      text: 'Pick a day your doctor works and a time slot that suits you.' },
    { icon: 'bi-camera-video', title: 'Talk by video or phone',
      text: 'Add your symptoms first, then your doctor calls you at the booked time.' }
  ];

  /**
   *
   * Which FAQ is open (null means none; the first starts open).
   *
   */
  openFaq: number | null = 0;

  /**
   *
   * From the API.
   *
   */
  doctors: any[] = [];

  /**
   *
   * True once the doctors have loaded, so the counts can be shown.
   *
   */
  loaded: boolean = false;

  /**
   *
   * A logged-in patient's next booked appointment (null if none).
   *
   */
  nextAppointment: any = null;

  /**
   *
   * The quick search in the hero.
   *
   */
  searchSpecialty: string = '';

  /**
   *
   * The town chosen in the quick search.
   *
   */
  searchCity: string = '';

  /**
   *
   * Gets the services, the logged-in user and the router.
   *
   */
  constructor(private telemedApi: TelemedApi, protected auth: Auth, private router: Router) {}

  /**
   *
   * Loads the doctors for the counts and, for patients, their next appointment.
   *
   */
  ngOnInit() {
    // ONE request for all doctors - the counts and the town list come from it
    this.telemedApi.getDoctors().subscribe({
      next: (data) => {
        this.doctors = data;
        this.loaded = true;
      },
      error: () => this.loaded = false     // API off: the page still works, counts show "…"
    });

    // a logged-in patient sees their real next appointment in the hero
    if (this.auth.user()?.role == 'patient') {
      this.telemedApi.getConsultations(1, 20, { status: 'booked', date_from: toIsoDate(new Date()) })
        .subscribe({
          next: (data) => {
            // soonest first: "2026-12-05 09:30" strings sort in time order
            const sorted = [...data].sort((a, b) =>
              (a.appointment.date + a.appointment.time_slot)
                .localeCompare(b.appointment.date + b.appointment.time_slot));
            this.nextAppointment = sorted[0] || null;
          },
          error: () => this.nextAppointment = null
        });
    }
  }

  /**
   *
   * How many doctors: all, or one specialty ("…" until the API answers).
   *
   * @param specialty A specialty name (empty for all).
   *
   */
  count(specialty: string = '') {
    if (!this.loaded) {
      return '…';
    }
    if (specialty) {
      return this.doctors.filter(doctor => doctor.specialty == specialty).length;
    }
    return this.doctors.length;
  }

  /**
   *
   * The towns that have at least one clinic, A-Z (used by the quick search + stats).
   *
   */
  towns() {
    const all = this.doctors.map(doctor => doctor.clinic.city);
    return [...new Set(all)].sort();       // Set removes duplicates
  }

  /**
   *
   * Quick search -> Find a doctor page with the choices in the URL.
   *
   */
  search() {
    this.router.navigate(['/doctors'], {
      queryParams: {
        specialty: this.searchSpecialty || null,      // null = leave it out of the URL
        city: this.searchCity || null
      }
    });
  }

  /**
   *
   * Opens a question, or closes it if it is already open.
   *
   * @param index The position in the list.
   *
   */
  toggleFaq(index: number) {
    this.openFaq = this.openFaq == index ? null : index;
  }

  /**
   *
   * The FAQ list - the first answer changes when you are logged in.
   *
   */
  faqs() {
    return [
      { q: 'How do I book an appointment?', a: this.bookingAnswer() },
      { q: 'What if it is an emergency?',
        a: 'Do not use this service. Call 999 or go to your nearest Emergency Department straight away. For urgent advice, call NHS 111.' },
      { q: 'Can I change or cancel my appointment?',
        a: 'Yes. Open My appointments, show the details of a booked appointment and choose Reschedule or Cancel.' },
      { q: 'Video or phone – which should I choose?',
        a: 'Video is best when the doctor may need to see something, like a rash. Phone is fine for most other problems.' },
      { q: 'Who can see my information?',
        a: 'Only you, the doctor you booked with and the site administrator.' }
    ];
  }

  /**
   *
   * The booking answer depends on whether you are already logged in.
   *
   */
  bookingAnswer() {
    const start = 'Go to Find a doctor, choose a doctor who is taking new patients and press Book. ' +
                  'Pick a day and time, then add a short note about your symptoms.';
    return this.auth.user() ? start : start + ' You will be asked to log in first.';
  }
}
