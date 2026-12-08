import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TelemedApi } from '../../services/telemed-api';
import { Auth } from '../../services/auth';
import { CountUp } from '../../directives/count-up';
import { toIsoDate } from '../../shared/booking-options';

/**
 * The top of "My appointments" for PATIENTS: a health summary built only from their real consultations
 * (the API returns only this patient's consultations, because of the token).
 */
@Component({
  selector: 'app-patient-summary',
  imports: [RouterModule, DatePipe, CountUp],
  templateUrl: './patient-summary.html',
  styleUrl: './patient-summary.css'
})
export class PatientSummary implements OnInit {
  /** Consultations. */
  consultations: any[] = [];
  /** Loading. */
  loading: boolean = true;
  /** Today. */
  today = toIsoDate(new Date());

  /**
   * the line chart's size (SVG units)
   */
  chartWidth = 600;
  /** Chart height. */
  chartHeight = 200;

  /** Angular injects the services this class uses. */
  constructor(private telemedApi: TelemedApi, protected auth: Auth) {}

  /** Angular lifecycle hook (ngOnInit). */
  ngOnInit() {
    // up to 50 of my consultations (the API's biggest page), oldest first
    this.telemedApi.getConsultations(1, 50).subscribe({
      next: (data) => {
        this.consultations = [...data].sort((a, b) =>
          (a.appointment.date + a.appointment.time_slot).localeCompare(b.appointment.date + b.appointment.time_slot));
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  /**
   * ===== profile =====
   */
  name() {
    // the name on my most recent booking, otherwise my username
    const last = this.consultations[this.consultations.length - 1];
    return last?.patient?.name || this.auth.user()?.user || '';
  }

  /** Initials. */
  initials() {
    return this.name().split(' ').map((word: string) => word.charAt(0)).join('').substring(0, 2).toUpperCase();
  }

  /**
   * ===== numbers =====
   */
  upcoming() {
    return this.consultations.filter(c => c.appointment.status == 'booked' && c.appointment.date >= this.today);
  }

  /** Completed count. */
  completedCount() {
    return this.consultations.filter(c => c.appointment.status == 'completed').length;
  }

  /**
   * every prescription from every consultation, newest first
   */
  prescriptions() {
    const all: any[] = [];
    for (const c of this.consultations) {
      for (const p of c.prescriptions || []) {
        all.push({ ...p, date: c.appointment.date, doctor: c.doctor.name });
      }
    }
    return all.reverse();
  }

  /**
   * the newest doctor's note
   */
  latestNote() {
    const withNotes = this.consultations.filter(c => c.consultation_notes?.diagnosis);
    return withNotes[withNotes.length - 1] || null;
  }

  /** Next appointment. */
  nextAppointment() {
    return this.upcoming()[0] || null;
  }

  /**
   * ===== symptom severity over time (one point per appointment with symptoms) =====
   */
  severityPoints() {
    return this.consultations
      .filter(c => (c.symptoms || []).length > 0)
      .slice(-8)                                            // the last 8
      .map(c => {
        const total = c.symptoms.reduce((sum: number, s: any) => sum + Number(s.severity), 0);
        return { date: c.appointment.date, value: Math.round(total / c.symptoms.length * 10) / 10 };
      });
  }

  /** Average severity. */
  averageSeverity() {
    const points = this.severityPoints();
    if (points.length == 0) {
      return '–';
    }
    return (points.reduce((sum, p) => sum + p.value, 0) / points.length).toFixed(1);
  }

  /**
   * x and y in SVG units for point i (severity 0-10, 10 at the top)
   */
  x(i: number) {
    const count = this.severityPoints().length;
    return count < 2 ? this.chartWidth / 2 : 20 + i * (this.chartWidth - 40) / (count - 1);
  }

  /** Y. */
  y(value: number) {
    return this.chartHeight - 20 - (value / 10) * (this.chartHeight - 40);
  }

  /**
   * "x1,y1 x2,y2 ..." for the line, and the same closed at the bottom for the shaded area
   */
  linePoints() {
    return this.severityPoints().map((p, i) => this.x(i) + ',' + this.y(p.value)).join(' ');
  }

  /** Area points. */
  areaPoints() {
    const points = this.severityPoints();
    if (points.length == 0) {
      return '';
    }
    const bottom = this.chartHeight - 20;
    return this.x(0) + ',' + bottom + ' ' + this.linePoints() + ' ' + this.x(points.length - 1) + ',' + bottom;
  }

  /**
   * a short sentence for screen readers instead of the drawing
   */
  chartSummary() {
    const points = this.severityPoints();
    if (points.length < 2) {
      return 'Not enough appointments with symptoms to show a trend yet.';
    }
    const first = points[0].value;
    const last = points[points.length - 1].value;
    const trend = last < first ? 'down' : last > first ? 'up' : 'level';
    return 'Average symptom severity went ' + trend + ' from ' + first + ' to ' + last + ' out of 10 over ' + points.length + ' appointments.';
  }
}
