import { Component } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { switchMap, catchError, of } from 'rxjs';
import { DoctorData } from '../../services/doctor-data';
import { TelemedApi } from '../../services/telemed-api';
import { Tilt } from '../../directives/tilt';
import { Reveal } from '../../directives/reveal';

@Component({
  selector: 'app-doctors',
  imports: [RouterModule, Tilt, Reveal],
  providers: [DoctorData, TelemedApi],
  templateUrl: './doctors.html',
  styleUrl: './doctors.css'
})
export class Doctors {
  doctor_list: any[] = [];

  specialties = ['General Practice', 'Dermatology', 'Cardiology',
                 'Paediatrics', 'Mental Health', 'Respiratory'];
  cities = ['Armagh', 'Ballymena', 'Belfast', 'Coleraine',
            'Derry', 'Enniskillen', 'Lisburn', 'Newry'];
  distances = [10, 25, 50, 100];

  // town centres [latitude, longitude] - so "near" works without sharing your location
  townCentres: any = {
    Armagh: [54.350, -6.652], Ballymena: [54.863, -6.276], Belfast: [54.597, -5.930],
    Coleraine: [55.133, -6.668], Derry: [54.997, -7.309], Enniskillen: [54.344, -7.632],
    Lisburn: [54.516, -6.058], Newry: [54.178, -6.338]
  };

  // the current search - all read from the URL
  specialty: string = '';
  city: string = '';
  accepting: boolean = false;
  lat: number | null = null;
  lng: number | null = null;
  distance: number = 25;
  nearLabel: string = '';

  loading: boolean = true;
  locating: boolean = false;
  errorMessage: string = '';

  constructor(protected doctorData: DoctorData,
              private telemedApi: TelemedApi,
              private route: ActivatedRoute,
              private router: Router) {}

  ngOnInit() {
    // every time the URL changes: read the filters, cancel the old request, send the new one
    this.route.queryParamMap.pipe(
      switchMap(params => {
        this.specialty = params.get('specialty') || '';
        this.city = params.get('city') || '';
        this.accepting = params.get('accepting') == 'true';
        this.lat = params.get('lat') ? Number(params.get('lat')) : null;
        this.lng = params.get('lng') ? Number(params.get('lng')) : null;
        this.distance = Number(params.get('distance')) || 25;
        this.nearLabel = params.get('near') || '';
        this.loading = true;
        this.errorMessage = '';

        // "near" search -> /doctors/nearby, otherwise -> /doctors with filters
        const request = this.isNearby()
          ? this.telemedApi.getNearbyDoctors(this.lat!, this.lng!, this.distance, this.specialty)
          : this.telemedApi.getDoctors({ specialty: this.specialty, city: this.city,
                                         accepting: this.accepting ? 'true' : '' });

        return request.pipe(
          catchError(error => {
            this.errorMessage = error.error?.error ||
                                "Sorry, we couldn't load the doctors. Please check the API is running.";
            return of([]);
          })
        );
      })
    ).subscribe(data => {
      this.doctor_list = data;
      this.loading = false;
    });
  }

  isNearby() {
    return this.lat !== null && this.lng !== null;
  }

  hasFilters() {
    return !!(this.specialty || this.city || this.accepting || this.isNearby());
  }

  // change the search by changing the URL (Back button and bookmarks work)
  updateUrl(changes: any) {
    this.router.navigate([], { relativeTo: this.route, queryParams: changes,
                               queryParamsHandling: 'merge' });
  }

  setSpecialty(value: string) {
    this.updateUrl({ specialty: value || null });     // null removes it from the URL
  }

  setCity(value: string) {
    this.updateUrl({ city: value || null });
  }

  setAccepting(checked: boolean) {
    this.updateUrl({ accepting: checked ? 'true' : null });
  }

  setDistance(value: string) {
    this.updateUrl({ distance: value });
  }

  // "My location" - the browser asks the user's permission first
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
          near: 'your location', city: null, accepting: null
        });
      },
      () => {
        this.locating = false;
        this.errorMessage = "We couldn't get your location (permission refused). Please choose a town instead.";
      },
      { timeout: 10000 }
    );
  }

  // "near a town" - uses that town's centre
  useTown(town: string) {
    if (!town) {
      return;
    }
    const [lat, lng] = this.townCentres[town];
    this.updateUrl({ lat: lat, lng: lng, near: town, city: null, accepting: null });
  }

  clearNearby() {
    this.updateUrl({ lat: null, lng: null, near: null, distance: null });
  }

  clearAll() {
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }
}