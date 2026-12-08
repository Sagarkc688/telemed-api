import { Component } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { switchMap, catchError, of } from 'rxjs';
import { TelemedApi } from '../../services/telemed-api';
import { Auth } from '../../services/auth';
import { PatientSummary } from '../patient-summary/patient-summary';
import { SymptomForm } from '../symptom-form/symptom-form';
import { AppointmentActions } from '../appointment-actions/appointment-actions';
import { NotesForm } from '../notes-form/notes-form';
import { Prescriptions } from '../prescriptions/prescriptions';
import { FeedbackForm } from '../feedback-form/feedback-form';

/**
 * Appointments page: filtered, paged list of consultations for the logged-in user (patient, doctor or admin).
 */
@Component({
  selector: 'app-appointments',
  imports: [RouterModule, DatePipe, TitleCasePipe, SymptomForm, AppointmentActions,
            NotesForm, Prescriptions, FeedbackForm, PatientSummary],
  templateUrl: './appointments.html',
  styleUrl: './appointments.css'
})
export class Appointments {
  /** Appointments. */
  appointments: any[] = [];
  /** Page. */
  page: number = 1;
  /** Page size. */
  pageSize: number = 5;

  /**
   * filters - all read from (and written to) the URL
   */
  status: string = '';
  /** Urgency. */
  urgency: string = '';
  /** Specialty. */
  specialty: string = '';
  /** Symptom. */
  symptom: string = '';
  /** Date from. */
  dateFrom: string = '';
  /** Date to. */
  dateTo: string = '';

  /** Loading. */
  loading: boolean = true;
  /** Error message. */
  errorMessage: string = '';
  /** Open id. */
  openId: string | null = null;     // which appointment is expanded
  /** Show filters. */
  showFilters: boolean = false;     // the filter bar opens with the "Filters" button

  /** Statuses. */
  statuses = ['pending', 'booked', 'completed', 'cancelled'];
  /** Urgencies. */
  urgencies = ['low', 'medium', 'high'];
  /** Specialties. */
  specialties = ['General Practice', 'Dermatology', 'Cardiology',
                 'Paediatrics', 'Mental Health', 'Respiratory'];
  /**
   * suggestions for the symptom box (the API matches the name exactly)
   */
  commonSymptoms = ['Headache', 'Fever', 'Cough', 'Sore throat', 'Rash', 'Chest pain',
                    'Shortness of breath', 'Anxiety', 'Low mood', 'Dry skin', 'Acne'];

  /** Angular injects the services this class uses. */
  constructor(private telemedApi: TelemedApi,
              private route: ActivatedRoute,
              private router: Router,
              protected auth: Auth) {}

  /** Angular lifecycle hook (ngOnInit). */
  ngOnInit() {
    // /appointments?page=2&status=completed&specialty=Cardiology&date_from=2026-01-01 ...
    this.route.queryParamMap.pipe(
      switchMap(params => {
        this.page = Math.max(Number(params.get('page')) || 1, 1);
        this.status = params.get('status') || '';
        this.urgency = params.get('urgency') || '';
        this.specialty = params.get('specialty') || '';
        this.symptom = params.get('symptom') || '';
        this.dateFrom = params.get('date_from') || '';
        this.dateTo = params.get('date_to') || '';
        this.loading = true;
        this.errorMessage = '';
        this.openId = null;

        const filters = {
          status: this.status, urgency: this.urgency, specialty: this.specialty,
          symptom: this.symptom, date_from: this.dateFrom, date_to: this.dateTo
        };

        return this.telemedApi.getConsultations(this.page, this.pageSize, filters).pipe(
          catchError(error => {
            // 401 is handled by the interceptor (sends you to log in)
            if (error.status != 401) {
              this.errorMessage = error.error?.error ||
                                  "Sorry, we couldn't load the appointments. Please try again.";
            }
            return of([]);
          })
        );
      })
    ).subscribe(data => {
      this.appointments = data;
      this.loading = false;
    });
  }

  /**
   * heading depends on who is logged in
   */
  heading() {
    const role = this.auth.user()?.role;
    if (role == 'doctor') return "My patients' appointments";
    if (role == 'admin') return 'All appointments';
    return 'My appointments';
  }

  /**
   * change the page/filters by changing the URL - so Back button and bookmarks work
   */
  updateUrl(changes: any) {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: changes,
      queryParamsHandling: 'merge'      // keep the other params
    });
  }

  /**
   * one method for every filter: setFilter('status', 'completed') - always back to page 1
   */
  setFilter(name: string, value: string) {
    this.updateUrl({ [name]: value.trim() || null, page: 1 });   // null removes it from the URL
  }

  /** Has filters. */
  hasFilters() {
    return !!(this.status || this.urgency || this.specialty ||
              this.symptom || this.dateFrom || this.dateTo);
  }

  /** Clear filters. */
  clearFilters() {
    this.updateUrl({ status: null, urgency: null, specialty: null, symptom: null,
                     date_from: null, date_to: null, page: 1 });
  }

  /** Previous page. */
  previousPage() {
    if (this.page > 1) {
      this.updateUrl({ page: this.page - 1 });
    }
  }

  /** Next page. */
  nextPage() {
    if (this.hasNextPage()) {
      this.updateUrl({ page: this.page + 1 });
    }
  }

  /**
   * the API doesn't send a total, so: a FULL page means there might be more
   */
  hasNextPage() {
    return this.appointments.length == this.pageSize;
  }

  /** Toggle. */
  toggle(id: string) {
    this.openId = this.openId == id ? null : id;
  }

  /**
   * the child form told us a symptom was added - show it straight away
   */
  onSymptomAdded(appointment: any, response: any) {
    appointment.symptoms = [...(appointment.symptoms || []), response.symptom];
    appointment.urgency_level = response.urgency_level;
  }

  /**
   * admin deleted one - take it off the list
   */
  onDeleted(id: string) {
    this.appointments = this.appointments.filter(a => a._id != id);
  }

  /**
   * 4 -> "★★★★☆"
   */
  stars(rating: number) {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  }
}