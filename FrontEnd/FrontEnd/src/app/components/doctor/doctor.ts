import { Component } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { switchMap, catchError, of } from 'rxjs';
import { DoctorData } from '../../services/doctor-data';
import { TelemedApi } from '../../services/telemed-api';

/**
 *
 * Doctor profile page: photo, details, about text and a map of the clinic.
 *
 */
@Component({
  selector: 'app-doctor',
  imports: [RouterModule],
  templateUrl: './doctor.html',
  styleUrl: './doctor.css'
})
export class Doctor {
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
   * Error message shown when the API call fails (empty means no error).
   *
   */
  errorMessage: string = '';

  /**
   *
   * The days of the week in order, used for the working-day buttons.
   *
   */
  weekDays: string[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  /**
   *
   * Safe Google Maps link for the clinic, shown in the map frame.
   *
   */
  mapUrl: SafeResourceUrl | null = null;

  /**
   *
   * Link that opens directions to the clinic in Google Maps.
   *
   */
  directionsUrl: string = '';

  /**
   *
   * Gets the services, the doctor id from the URL and the sanitizer for the map.
   *
   */
  constructor(protected doctorData: DoctorData,
              private telemedApi: TelemedApi,
              private route: ActivatedRoute,
              private sanitizer: DomSanitizer) {}

  /**
   *
   * Loads the doctor from the API and builds the map links.
   *
   */
  ngOnInit() {
    this.route.paramMap.pipe(
      // new id in the URL -> cancel any old request, fetch this doctor
      switchMap(params => {
        const id = params.get('id') || '';
        this.loading = true;
        this.notFound = false;
        this.errorMessage = '';

        return this.telemedApi.getDoctor(id).pipe(
          catchError(error => {
            // 400 = not a valid MongoDB id, 404 = no doctor with that id
            if (error.status == 400 || error.status == 404) {
              this.notFound = true;
            } else {
              this.errorMessage = "Sorry, we couldn't load this doctor. Please check the API is running.";
            }
            return of(null);
          })
        );
      })
    ).subscribe(doctor => {
      this.doctor = doctor;
      this.loading = false;
      if (doctor) {
        this.makeMap();
      }
    });
  }

  /**
   *
   * True if the doctor works on this day.
   *
   * @param day A day, e.g. "Mon".
   *
   */
  isAvailable(day: string) {
    return this.doctor.available_days.some(
      (d: string) => d.substring(0, 3).toLowerCase() == day.toLowerCase()
    );
  }

  /**
   *
   * Build an OpenStreetMap link from the clinic's GeoJSON [lng, lat].
   *
   */
  makeMap() {
    let lng = this.doctor.clinic.location.coordinates[0];
    let lat = this.doctor.clinic.location.coordinates[1];
    let box = 0.01;

    let url = 'https://www.openstreetmap.org/export/embed.html?bbox='
              + (lng - box) + ',' + (lat - box) + ','
              + (lng + box) + ',' + (lat + box)
              + '&layer=mapnik&marker=' + lat + ',' + lng;

    this.mapUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
    this.directionsUrl = 'https://www.openstreetmap.org/?mlat=' + lat
                         + '&mlon=' + lng + '#map=16/' + lat + '/' + lng;
  }
}