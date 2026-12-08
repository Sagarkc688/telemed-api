import { Component, OnDestroy, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Subject, Subscription, switchMap, catchError, of, debounceTime, distinctUntilChanged } from 'rxjs';
import { DoctorData } from '../../services/doctor-data';
import { TelemedApi } from '../../services/telemed-api';
import { Auth } from '../../services/auth';
import { nextWorkingDates } from '../../shared/booking-options';

/**
 *
 * Find a doctor page: search by name, specialty, town or near me, sort, and doctor cards. All filters live in the URL.
 *
 */
@Component({
  selector: 'app-doctors',
  imports: [RouterModule, DatePipe],
  templateUrl: './doctors.html',
  styleUrl: './doctors.css'
})
export class Doctors implements OnInit, OnDestroy {
  /**
   *
   * The doctors that match the search.
   *
   */
  doctor_list: any[] = [];

  /**
   *
   * The six specialties offered, used in the specialty dropdowns.
   *
   */
  specialties = ['General Practice', 'Dermatology', 'Cardiology',
                 'Paediatrics', 'Mental Health', 'Respiratory'];

  /**
   *
   * The towns that have a clinic, used in the town dropdown.
   *
   */
  cities = ['Armagh', 'Ballymena', 'Belfast', 'Coleraine',
            'Derry', 'Enniskillen', 'Lisburn', 'Newry'];

  /**
   *
   * Search radius options in km for "near you".
   *
   */
  distances = [10, 25, 50, 100];

  /**
   *
   * The current search - ALL read from the URL (so Back, refresh and bookmarks work).
   *
   */
  name: string = '';

  /**
   *
   * The specialty filter (empty means all).
   *
   */
  specialty: string = '';

  /**
   *
   * The town filter (empty means all).
   *
   */
  city: string = '';

  /**
   *
   * True to show only doctors taking new patients.
   *
   */
  accepting: boolean = false;

  /**
   *
   * The sort order: '' (soonest, or nearest when near you), 'experience' or 'name'.
   *
   */
  sort: string = '';

  /**
   *
   * Latitude for "near you" (null when not used).
   *
   */
  lat: number | null = null;

  /**
   *
   * Longitude for "near you" (null when not used).
   *
   */
  lng: number | null = null;

  /**
   *
   * The search radius in km for "near you".
   *
   */
  distance: number = 25;

  /**
   *
   * "Show more" instead of pages (the lecturer removed paging from GET /doctors).
   *
   */
  pageSize = 12;

  /**
   *
   * How many doctor cards are shown before "Show more".
   *
   */
  visibleCount = 12;

  /**
   *
   * True while the data is loading from the API, so a spinner can be shown.
   *
   */
  loading: boolean = true;

  /**
   *
   * True while the browser is finding the location.
   *
   */
  locating: boolean = false;

  /**
   *
   * Error message shown when the API call fails (empty means no error).
   *
   */
  errorMessage: string = '';

  /**
   *
   * Six grey placeholder cards shown while loading.
   *
   */
  skeletons = [1, 2, 3, 4, 5, 6];

  /**
   *
   * Ids of doctors whose photo failed to load, so initials are shown instead.
   *
   */
  brokenPhotos = new Set<string>();

  /**
   *
   * Typing in the name box: wait until the user stops for 300ms, THEN search.
   *
   */
  private nameTyped = new Subject<string>();

  /**
   *
   * Every subscription, so they can all be stopped when the page closes.
   *
   */
  private subscriptions = new Subscription();

  /**
   *
   * Gets the services, the logged-in user and the router.
   *
   */
  constructor(protected doctorData: DoctorData,
              protected auth: Auth,
              private telemedApi: TelemedApi,
              private route: ActivatedRoute,
              private router: Router) {}

  /**
   *
   * Reads the filters from the URL and loads the matching doctors (switchMap cancels old requests).
   *
   */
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

  /**
   *
   * Runs when the page is closed: stops the subscriptions so nothing keeps running in the background.
   *
   */
  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  /**
   *
   * The API already sorts by distance (nearby), experience or name.
   * "Soonest available" is worked out here from each doctor's working days.
   *
   * @param list The doctors to sort.
   *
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
   *
   * The next day this doctor works (from tomorrow), or null if none.
   *
   * @param doctor A doctor from the API.
   *
   */
  nextDate(doctor: any): Date | null {
    return nextWorkingDates(doctor.available_days || [], 1)[0] || null;
  }

  /**
   *
   * The doctors to show now (up to visibleCount).
   *
   */
  visibleDoctors() {
    return this.doctor_list.slice(0, this.visibleCount);
  }

  /**
   *
   * Shows 12 more doctors.
   *
   */
  showMore() {
    this.visibleCount += this.pageSize;
  }

  /**
   *
   * Only patients and guests can book (doctors and admins don't).
   *
   */
  canBook() {
    const role = this.auth.user()?.role;
    return !role || role == 'patient';
  }

  /**
   *
   * Turns "Dr Aoife Wilson" into "AW" for doctors without a photo.
   *
   * @param name The doctor's name.
   *
   */
  initials(name: string) {
    return name.replace('Dr ', '').split(' ').map(w => w.charAt(0)).join('').substring(0, 2);
  }

  /**
   *
   * True when searching near a location.
   *
   */
  isNearby() {
    return this.lat !== null && this.lng !== null;
  }

  /**
   *
   * True if any filter is in use (shows Clear all).
   *
   */
  hasFilters() {
    return !!(this.name || this.specialty || this.city || this.accepting || this.sort || this.isNearby());
  }

  /**
   *
   * Change the search by changing the URL
   * replaceUrl = true for typing, so every letter isn't a separate Back step.
   *
   * @param changes The URL query parameters to change (null removes one).
   * @param replaceUrl True while typing, so the Back button does not go back one letter at a time.
   *
   */
  updateUrl(changes: any, replaceUrl: boolean = false) {
    this.router.navigate([], { relativeTo: this.route, queryParams: changes,
                               queryParamsHandling: 'merge', replaceUrl: replaceUrl });
  }

  /**
   *
   * Sends each key press to the name search (debounced before searching).
   *
   * @param value The value chosen in the control.
   *
   */
  onNameInput(value: string) {
    this.nameTyped.next(value);
  }

  /**
   *
   * Puts the chosen specialty in the URL.
   *
   * @param value The value chosen in the control.
   *
   */
  setSpecialty(value: string) {
    this.updateUrl({ specialty: value || null });     // null removes it from the URL
  }

  /**
   *
   * The Location control: a town, or "near" = use my location.
   *
   * @param value The value chosen in the control.
   *
   */
  setLocation(value: string) {
    if (value == 'near') {
      this.useMyLocation();
    } else {
      this.updateUrl({ city: value || null, lat: null, lng: null, distance: null });
    }
  }

  /**
   *
   * Puts the "accepting new patients" choice in the URL.
   *
   * @param checked True if the switch is on.
   *
   */
  setAccepting(checked: boolean) {
    this.updateUrl({ accepting: checked ? 'true' : null });
  }

  /**
   *
   * Puts the chosen sort order in the URL ("Nearest" asks for the location first).
   *
   * @param value The value chosen in the control.
   *
   */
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

  /**
   *
   * Puts the chosen search radius in the URL.
   *
   * @param value The value chosen in the control.
   *
   */
  setDistance(value: string) {
    this.updateUrl({ distance: value });
  }

  /**
   *
   * "Use my location" - the browser asks the user's permission first.
   *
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

  /**
   *
   * Removes every filter from the URL.
   *
   */
  clearAll() {
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }
}
