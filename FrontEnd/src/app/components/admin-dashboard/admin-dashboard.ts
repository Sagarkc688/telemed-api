import { Component } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { TelemedApi } from '../../services/telemed-api';
import { CountUp } from '../../directives/count-up';

/**
 *
 * Admin dashboard: tiles, monthly chart and rankings from the 5 analytics endpoints.
 *
 */
@Component({
  selector: 'app-admin-dashboard',
  imports: [DecimalPipe, RouterModule, CountUp],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css'
})
export class AdminDashboard {
  /**
   *
   * The six specialties offered, used in the specialty dropdowns.
   *
   */
  specialties = ['General Practice', 'Dermatology', 'Cardiology',
                 'Paediatrics', 'Mental Health', 'Respiratory'];

  /**
   *
   * Consultations per month (total, completed, cancelled) from the analytics API.
   *
   */
  monthly: any[] = [];

  /**
   *
   * Average rating for each doctor from the analytics API.
   *
   */
  ratings: any[] = [];

  /**
   *
   * The busiest days and time slots from the analytics API.
   *
   */
  peak: any = { busiest_days: [], busiest_time_slots: [] };

  /**
   *
   * The most common symptoms (filtered by specialty).
   *
   */
  symptoms: any[] = [];

  /**
   *
   * The most prescribed medicines (filtered by specialty).
   *
   */
  medicines: any[] = [];

  /**
   *
   * Specialty chosen for the Top symptoms filter (empty means all).
   *
   */
  symptomSpecialty: string = '';

  /**
   *
   * Specialty chosen for the Top medicines filter (empty means all).
   *
   */
  medicineSpecialty: string = '';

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
   * Gets the API service.
   *
   */
  constructor(private telemedApi: TelemedApi) {}

  /**
   *
   * Loads all five analytics endpoints at the same time with forkJoin.
   *
   */
  ngOnInit() {
    // forkJoin = send 3 requests AT THE SAME TIME and wait until all 3 have answered
    forkJoin({
      monthly: this.telemedApi.getMonthly(),
      ratings: this.telemedApi.getDoctorRatings(),
      peak: this.telemedApi.getPeakTimes()
    }).subscribe({
      next: (result) => {
        this.monthly = result.monthly;
        this.ratings = result.ratings;
        this.peak = result.peak;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = "Sorry, we couldn't load the dashboard. Please check the API is running.";
        this.loading = false;
      }
    });

    // these two have their own filters, so they load separately
    this.loadSymptoms();
    this.loadMedicines();
  }

  /**
   *
   * Reloads the Top symptoms list for the chosen specialty.
   *
   */
  loadSymptoms() {
    this.telemedApi.getTopSymptoms(this.symptomSpecialty)
      .subscribe(data => this.symptoms = data);
  }

  /**
   *
   * Reloads the Top medicines list for the chosen specialty.
   *
   */
  loadMedicines() {
    this.telemedApi.getTopMedicines(this.medicineSpecialty)
      .subscribe(data => this.medicines = data);
  }

  // ===== numbers for the tiles =====

  /**
   *
   * Adds up one field across every month with reduce(), e.g. all completed consultations.
   *
   * @param field The field to use, e.g. "total".
   *
   */
  totalOf(field: string) {
    return this.monthly.reduce((sum, month) => sum + month[field], 0);
  }

  /**
   *
   * The average of all doctor ratings, for the rating tile.
   *
   */
  averageRating() {
    if (this.ratings.length == 0) {
      return 0;
    }
    return this.ratings.reduce((sum, r) => sum + r.average_rating, 0) / this.ratings.length;
  }

  /**
   *
   * Bar length as a % of the BIGGEST value in the list (so the biggest = 100%).
   *
   * @param value This bar's number.
   * @param list All the items in the chart.
   * @param field The field to use, e.g. "total".
   *
   */
  barWidth(value: number, list: any[], field: string) {
    const biggest = Math.max(...list.map(item => item[field]));
    return biggest ? (value / biggest) * 100 : 0;
  }

  // ===== helpers for the new layout =====

  /**
   *
   * "2026-03" -> "Mar".
   *
   * @param month A month, e.g. "2026-03".
   *
   */
  monthLabel(month: string) {
    return new Date(month + '-01').toLocaleString('en-GB', { month: 'short' });
  }

  /**
   *
   * Part of the total as a whole %, e.g. completed 197 of 302 -> 65.
   *
   * @param field The field to use, e.g. "total".
   *
   */
  percentOf(field: string) {
    const total = this.totalOf('total');
    return total ? Math.round(this.totalOf(field) / total * 100) : 0;
  }

  /**
   *
   * The month with the most consultations.
   *
   */
  busiestMonth() {
    if (this.monthly.length == 0) {
      return null;
    }
    return this.monthly.reduce((best, month) => month.total > best.total ? month : best);
  }

  /**
   *
   * Bar HEIGHT for the monthly chart: % of the biggest month.
   *
   * @param value This bar's number.
   *
   */
  columnHeight(value: number) {
    return this.barWidth(value, this.monthly, 'total');
  }
}
