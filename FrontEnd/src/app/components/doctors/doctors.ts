import { Component, OnDestroy, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Subject, Subscription, switchMap, catchError, of, debounceTime, distinctUntilChanged } from 'rxjs';
import { DoctorData } from '../../services/doctor-data';
import { TelemedApi } from '../../services/telemed-api';
import { Auth } from '../../services/auth';
import { nextWorkingDates } from '../../shared/booking-options';

/**
 * Find a doctor page: search by name, specialty, town or near me, sort, and doctor cards. All filters live in the URL.
 */
@Component({
  selector: 'app-doctors',
  imports: [RouterModule, DatePipe],
  templateUrl: './doctors.html',
  styleUrl: './doctors.css'
})
export class Doctors implements OnInit, OnDestroy {
  /** Doctor list. */
  doctor_list: any[] = [];

  /** Specialties. */
  specialties = ['General Practice', 'Dermatology', 'Cardiology',
                 'Paediatrics', 'Mental Health', 'Respiratory'];
  /** Cities. */
  cities = ['Armagh', 'Ballymena', 'Belfast', 'Coleraine',
            'Derry', 'Enniskillen', 'Lisburn', 'Newry'];
  /** Distances. */
  distances = [10, 25, 50, 100];

  /**
   * the current search - ALL read from the URL (so Back, refresh and bookmarks work)
   */
  name: string = '';
  /** Specialty. */
  specialty: string = '';
  /** City. */
  city: string = '';
  /** Accepting. */
  accepting: boolean = false;
  /** Sort. */
  sort: string = '';             // '' = soonest (or nearest when searching near you), 'experience', 'name'
  /** Lat. */
  lat: number | null = null;
  /** Lng. */
  lng: number | null = null;
  /** Distance. */
  distance: number = 25;

  /**
   * "Show more" instead of pages (the lecturer removed paging from GET /doctors)
   */
  pageSize = 12;
  /** Visible count. */
  visibleCount = 12;

  /** Loading. */
  loading: boolean = true;
  /** Locating. */
  locating: boolean = false;
  /** Error message. */
  errorMessage: string = '';
  /** Skeletons. */
  skeletons = [1, 2, 3, 4, 5, 6];      // grey placeholder cards while loading
  /** Broken photos. */
  brokenPhotos = new Set<string>();     // doctors whose photo failed -> show initials

  /**
   * typing in the name box: wait until the user stops for 300ms, THEN search
   */
  private nameTyped = new Subject<string>();
  /** Subscriptions. */
  private subscriptions = new Subscription();

  /** Angular injects the services this class uses. */
  constructor(protected doctorData: DoctorData,
              protected auth: Auth,
              private telemedApi: TelemedApi,
              private route: ActivatedRoute,
              private router: Router) {}

  /** Angular lifecycle hook (ngOnInit). */
  ngOnInit() {
    // every time the URL changes: read the filters, cancel the old request, send the new one
    this.subscriptions.add(this.route.queryParamMap.pipe(
      switchMap(params => {
        this.name = params.get('name') || '';
        this.specialty = params.get('specialty') || '';
        this.city = params.get('city') || '';
        this.accepting = params.get('accepting') == 'true';
        this.sort = params.get('sort') || '';
        this.lat = params.get('lat') ? Number(params.get('lat')) : null;
        this.lng = params.get('lng') ? Number(params.get('lng')) : null;
        this.distance = Number(params.get('distance')) || 25;
        this.loading = true;
        this.errorMessage = '';
        this.visibleCount = this.pageSize;

        const accepting = this.accepting ? 'true' : '';
        // near you -> /doctors/nearby (nearest first), otherwise /doctors with filters + sort
        const request = this.isNearby()
          ? this.telemedApi.getNearbyDoctors(this.lat!, this.lng!, this.distance, this.specialty,
                                             { name: this.name, accepting: accepting })
          : this.telemedApi.getDoctors({ name: this.name, specialty: this.specialty, city: this.city,
                                         accepting: accepting, sort: this.sort });

        return request.pipe(
          catchError(error => {
            this.errorMessage = error.error?.error ||
                                "Sorry, we couldn't load the doctors. Please check the API is running.";
            return of([]);
          })
        );
      })
    ).subscribe(data => {
      this.doctor_list = this.sortList(data);
      this.loading = false;
    }));

    // debounceTime = wait for a pause in typing, distinctUntilChanged = skip if nothing changed
    this.subscriptions.add(this.nameTyped.pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(value => this.updateUrl({ name: value.trim() || null }, true)));
  }

  /** Angular lifecycle hook (ngOnDestroy). */
  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  /**
   * the API already sorts by distance (nearby), experience or name.
   * "Soonest available" is worked out here from each doctor's working days.
   */
  sortList(list: any[]) {
    if (this.sort == 'experience' && this.isNearby()) {
      return [...list].sort((a, b) => b.years_experience - a.years_experience);
    }
    if (this.sort == 'name' && this.isNearby()) {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (this.sort == '' && !this.isNearby()) {
      // soonest first; doctors with no working days go last
      return [...list].sort((a, b) =>
        (this.nextDate(a)?.getTime() ?? Infinity) - (this.nextDate(b)?.getTime() ?? Infinity));
    }
    return list;
  }

  /**
   * the next day this doctor works (from tomorrow), or null if none
   */
  nextDate(doctor: any): Date | null {
    return nextWorkingDates(doctor.available_days || [], 1)[0] || null;
  }

  /** Visible doctors. */
  visibleDoctors() {
    return this.doctor_list.slice(0, this.visibleCount);
  }

  /** Show more. */
  showMore() {
    this.visibleCount += this.pageSize;
  }

  /**
   * only patients and guests can book (doctors and admins don't)
   */
  canBook() {
    const role = this.auth.user()?.role;
    return !role || role == 'patient';
  }

  /** Initials. */
  initials(name: string) {
    return name.replace('Dr ', '').split(' ').map(w => w.charAt(0)).join('').substring(0, 2);
  }

  /** Is nearby. */
  isNearby() {
    return this.lat !== null && this.lng !== null;
  }

  /** Has filters. */
  hasFilters() {
    return !!(this.name || this.specialty || this.city || this.accepting || this.sort || this.isNearby());
  }

  /**
   * change the search by changing the URL
   * replaceUrl = true for typing, so every letter isn't a separate Back step
   */
  updateUrl(changes: any, replaceUrl: boolean = false) {
    this.router.navigate([], { relativeTo: this.route, queryParams: changes,
                               queryParamsHandling: 'merge', replaceUrl: replaceUrl });
  }

  /** On name input. */
  onNameInput(value: string) {
    this.nameTyped.next(value);
  }

  /** Set specialty. */
  setSpecialty(value: string) {
    this.updateUrl({ specialty: value || null });     // null removes it from the URL
  }

  /**
   * the Location control: a town, or "near" = use my location
   */
  setLocation(value: string) {
    if (value == 'near') {
      this.useMyLocation();
    } else {
      this.updateUrl({ city: value || null, lat: null, lng: null, distance: null });
    }
  }

  /** Set accepting. */
  setAccepting(checked: boolean) {
    this.updateUrl({ accepting: checked ? 'true' : null });
  }

  /** Set sort. */
  setSort(value: string) {
    if (value == 'nearest') {
      // "Nearest" needs to know where you are
      if (this.isNearby()) {
        this.updateUrl({ sort: null });
      } else {
        this.useMyLocation();
      }
      return;
    }
    this.updateUrl({ sort: value || null });
  }

  /** Set distance. */
  setDistance(value: string) {
    this.updateUrl({ distance: value });
  }

  /**
   * "Use my location" - the browser asks the user's permission first
   */
  useMyLocation() {
    if (!('geolocation' in navigator)) {
      this.errorMessage = "Your browser can't share your location. Please choose a town instead.";
      return;
    }
    this.locating = true;
    this.errorMessage = '';

    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.locating = false;
        this.updateUrl({
          lat: position.coords.latitude.toFixed(4),
          lng: position.coords.longitude.toFixed(4),
          city: null, sort: null
        });
      },
      () => {
        this.locating = false;
        this.errorMessage = "We couldn't get your location (permission refused). Please choose a town instead.";
      },
      { timeout: 10000 }
    );
  }

  /** Clear all. */
  clearAll() {
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }
}
