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
 *
 * Appointments page: filtered, paged list of consultations for the logged-in user (patient, doctor or admin).
 *
 */
@Component({
  selector: 'app-appointments',
  imports: [RouterModule, DatePipe, TitleCasePipe, SymptomForm, AppointmentActions,
            NotesForm, Prescriptions, FeedbackForm, PatientSummary],
  templateUrl: './appointments.html',
  styleUrl: './appointments.css'
})
export class Appointments {
  /**
   *
   * The appointments on the current page.
   *
   */
  appointments: any[] = [];

  /**
   *
   * The current page number (starts at 1).
   *
   */
  page: number = 1;

  /**
   *
   * How many appointments are shown on each page.
   *
   */
  pageSize: number = 5;

  /**
   *
   * Filters - all read from (and written to) the URL.
   *
   */
  status: string = '';

  /**
   *
   * The urgency filter (empty means all).
   *
   */
  urgency: string = '';

  /**
   *
   * The specialty filter (empty means all).
   *
   */
  specialty: string = '';

  /**
   *
   * The symptom filter (empty means all).
   *
   */
  symptom: string = '';

  /**
   *
   * Only show appointments on or after this date.
   *
   */
  dateFrom: string = '';

  /**
   *
   * Only show appointments on or before this date.
   *
   */
  dateTo: string = '';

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
   * The id of the appointment whose details are open (null means none).
   *
   */
  openId: string | null = null;

  /**
   *
   * True when the filter bar is open (the Filters button).
   *
   */
  showFilters: boolean = false;

  /**
   *
   * The appointment statuses, for the status filter.
   *
   */
  statuses = ['pending', 'booked', 'completed', 'cancelled'];

  /**
   *
   * The urgency levels, for the urgency filter.
   *
   */
  urgencies = ['low', 'medium', 'high'];

  /**
   *
   * The six specialties offered, used in the specialty dropdowns.
   *
   */
  specialties = ['General Practice', 'Dermatology', 'Cardiology',
                 'Paediatrics', 'Mental Health', 'Respiratory'];

  /**
   *
   * Suggestions for the symptom box (the API matches the name exactly).
   *
   */
  commonSymptoms = ['Headache', 'Fever', 'Cough', 'Sore throat', 'Rash', 'Chest pain',
                    'Shortness of breath', 'Anxiety', 'Low mood', 'Dry skin', 'Acne'];

  /**
   *
   * Gets the API service, the logged-in user and the router.
   *
   */
  constructor(private telemedApi: TelemedApi,
              private route: ActivatedRoute,
              private router: Router,
              protected auth: Auth) {}

  /**
   *
   * Reads the filters and page from the URL and loads the matching appointments (switchMap cancels old requests).
   *
   */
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
   *
   * Heading depends on who is logged in.
   *
   */
  heading() {
    const role = this.auth.user()?.role;
    if (role == 'doctor') return "My patients' appointments";
    if (role == 'admin') return 'All appointments';
    return 'My appointments';
  }

  /**
   *
   * Change the page/filters by changing the URL - so Back button and bookmarks work.
   *
   * @param changes Only the fields to change.
   *
   */
  updateUrl(changes: any) {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: changes,
      queryParamsHandling: 'merge'      // keep the other params
    });
  }

  /**
   *
   * One method for every filter: setFilter('status', 'completed') - always back to page 1.
   *
   * @param name The filter to change, e.g. "status".
   * @param value The new value (empty removes the filter).
   *
   */
  setFilter(name: string, value: string) {
    this.updateUrl({ [name]: value.trim() || null, page: 1 });   // null removes it from the URL
  }

  /**
   *
   * True if any filter is in use (shows the Clear filters button).
   *
   */
  hasFilters() {
    return !!(this.status || this.urgency || this.specialty ||
              this.symptom || this.dateFrom || this.dateTo);
  }

  /**
   *
   * Removes every filter from the URL and goes back to page 1.
   *
   */
  clearFilters() {
    this.updateUrl({ status: null, urgency: null, specialty: null, symptom: null,
                     date_from: null, date_to: null, page: 1 });
  }

  /**
   *
   * Goes to the previous page of appointments.
   *
   */
  previousPage() {
    if (this.page > 1) {
      this.updateUrl({ page: this.page - 1 });
    }
  }

  /**
   *
   * Goes to the next page of appointments.
   *
   */
  nextPage() {
    if (this.hasNextPage()) {
      this.updateUrl({ page: this.page + 1 });
    }
  }

  /**
   *
   * The API doesn't send a total, so: a FULL page means there might be more.
   *
   */
  hasNextPage() {
    return this.appointments.length == this.pageSize;
  }

  /**
   *
   * Opens an appointment's details, or closes them if they are already open.
   *
   * @param id The MongoDB id.
   *
   */
  toggle(id: string) {
    this.openId = this.openId == id ? null : id;
  }

  /**
   *
   * The child form told us a symptom was added - show it straight away.
   *
   * @param appointment An appointment from the API.
   * @param response The new symptom returned by the API.
   *
   */
  onSymptomAdded(appointment: any, response: any) {
    appointment.symptoms = [...(appointment.symptoms || []), response.symptom];
    appointment.urgency_level = response.urgency_level;
  }

  /**
   *
   * Admin deleted one - take it off the list.
   *
   * @param id The MongoDB id.
   *
   */
  onDeleted(id: string) {
    this.appointments = this.appointments.filter(a => a._id != id);
  }

  /**
   *
   * 4 -> "★★★★☆".
   *
   * @param rating A rating from 1 to 5.
   *
   */
  stars(rating: number) {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  }
}