import { Component } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { TelemedApi } from '../../services/telemed-api';
import { CountUp } from '../../directives/count-up';

/**
 * Admin dashboard: tiles, monthly chart and rankings from the 5 analytics endpoints.
 */
@Component({
  selector: 'app-admin-dashboard',
  imports: [DecimalPipe, RouterModule, CountUp],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css'
})
export class AdminDashboard {
  /** Specialties. */
  specialties = ['General Practice', 'Dermatology', 'Cardiology',
                 'Paediatrics', 'Mental Health', 'Respiratory'];

  /** Monthly. */
  monthly: any[] = [];
  /** Ratings. */
  ratings: any[] = [];
  /** Peak. */
  peak: any = { busiest_days: [], busiest_time_slots: [] };
  /** Symptoms. */
  symptoms: any[] = [];
  /** Medicines. */
  medicines: any[] = [];

  /** Symptom specialty. */
  symptomSpecialty: string = '';
  /** Medicine specialty. */
  medicineSpecialty: string = '';

  /** Loading. */
  loading: boolean = true;
  /** Error message. */
  errorMessage: string = '';

  /** Angular injects the services this class uses. */
  constructor(private telemedApi: TelemedApi) {}

  /** Angular lifecycle hook (ngOnInit). */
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

  /** Load symptoms. */
  loadSymptoms() {
    this.telemedApi.getTopSymptoms(this.symptomSpecialty)
      .subscribe(data => this.symptoms = data);
  }

  /** Load medicines. */
  loadMedicines() {
    this.telemedApi.getTopMedicines(this.medicineSpecialty)
      .subscribe(data => this.medicines = data);
  }

  /**
   * ===== numbers for the tiles =====
   * reduce = add up one field across the whole list
   */
  totalOf(field: string) {
    return this.monthly.reduce((sum, month) => sum + month[field], 0);
  }

  /** Average rating. */
  averageRating() {
    if (this.ratings.length == 0) {
      return 0;
    }
    return this.ratings.reduce((sum, r) => sum + r.average_rating, 0) / this.ratings.length;
  }

  /**
   * bar length as a % of the BIGGEST value in the list (so the biggest = 100%)
   */
  barWidth(value: number, list: any[], field: string) {
    const biggest = Math.max(...list.map(item => item[field]));
    return biggest ? (value / biggest) * 100 : 0;
  }

  // ===== helpers for the new layout =====

  /**
   * "2026-03" -> "Mar"
   */
  monthLabel(month: string) {
    return new Date(month + '-01').toLocaleString('en-GB', { month: 'short' });
  }

  /**
   * part of the total as a whole %, e.g. completed 197 of 302 -> 65
   */
  percentOf(field: string) {
    const total = this.totalOf('total');
    return total ? Math.round(this.totalOf(field) / total * 100) : 0;
  }

  /**
   * the month with the most consultations
   */
  busiestMonth() {
    if (this.monthly.length == 0) {
      return null;
    }
    return this.monthly.reduce((best, month) => month.total > best.total ? month : best);
  }

  /**
   * bar HEIGHT for the monthly chart: % of the biggest month
   */
  columnHeight(value: number) {
    return this.barWidth(value, this.monthly, 'total');
  }
}
