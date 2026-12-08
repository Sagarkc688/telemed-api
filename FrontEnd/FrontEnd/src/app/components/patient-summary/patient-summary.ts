import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TelemedApi } from '../../services/telemed-api';
import { Auth } from '../../services/auth';
import { CountUp } from '../../directives/count-up';
import { toIsoDate } from '../../shared/booking-options';

/**
 *
 * The top of "My appointments" for PATIENTS: a health summary built only from their real consultations
 * (the API returns only this patient's consultations, because of the token).
 *
 */
@Component({
  selector: 'app-patient-summary',
  imports: [RouterModule, DatePipe, CountUp],
  templateUrl: './patient-summary.html',
  styleUrl: './patient-summary.css'
})
export class PatientSummary implements OnInit {
  /**
   *
   * All of the patient's consultations, oldest first.
   *
   */
  consultations: any[] = [];

  /**
   *
   * True while the data is loading from the API, so a spinner can be shown.
   *
   */
  loading: boolean = true;

  /**
   *
   * Today's date as YYYY-MM-DD, the format the API uses.
   *
   */
  today = toIsoDate(new Date());

  /**
   *
   * The line chart's size (SVG units).
   *
   */
  chartWidth = 600;

  /**
   *
   * Height of the severity chart in SVG units.
   *
   */
  chartHeight = 200;

  /**
   *
   * Gets the API service and the logged-in patient.
   *
   */
  constructor(private telemedApi: TelemedApi, protected auth: Auth) {}

  /**
   *
   * Loads the patient's consultations (the token makes the API return only theirs).
   *
   */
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

  // ===== profile =====

  /**
   *
   * The patient's name from their latest booking (or their username).
   *
   */
  name() {
    // the name on my most recent booking, otherwise my username
    const last = this.consultations[this.consultations.length - 1];
    return last?.patient?.name || this.auth.user()?.user || '';
  }

  /**
   *
   * The patient's initials for the avatar.
   *
   */
  initials() {
    return this.name().split(' ').map((word: string) => word.charAt(0)).join('').substring(0, 2).toUpperCase();
  }

  // ===== numbers =====

  /**
   *
   * Booked appointments from today onwards.
   *
   */
  upcoming() {
    return this.consultations.filter(c => c.appointment.status == 'booked' && c.appointment.date >= this.today);
  }

  /**
   *
   * How many appointments are completed.
   *
   */
  completedCount() {
    return this.consultations.filter(c => c.appointment.status == 'completed').length;
  }

  /**
   *
   * Every prescription from every consultation, newest first.
   *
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
   *
   * The newest doctor's note.
   *
   */
  latestNote() {
    const withNotes = this.consultations.filter(c => c.consultation_notes?.diagnosis);
    return withNotes[withNotes.length - 1] || null;
  }

  /**
   *
   * The next booked appointment (null if none).
   *
   */
  nextAppointment() {
    return this.upcoming()[0] || null;
  }

  // ===== symptom severity over time (one point per appointment with symptoms) =====

  /**
   *
   * One chart point per appointment with symptoms: the average severity of its symptoms (the last 8).
   *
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

  /**
   *
   * The average symptom severity across the chart points.
   *
   */
  averageSeverity() {
    const points = this.severityPoints();
    if (points.length == 0) {
      return '–';
    }
    return (points.reduce((sum, p) => sum + p.value, 0) / points.length).toFixed(1);
  }

  /**
   *
   * X and y in SVG units for point i (severity 0-10, 10 at the top).
   *
   * @param i The number of the point (0 = first).
   *
   */
  x(i: number) {
    const count = this.severityPoints().length;
    return count < 2 ? this.chartWidth / 2 : 20 + i * (this.chartWidth - 40) / (count - 1);
  }

  /**
   *
   * The y position in the chart for a severity (10 at the top).
   *
   * @param value A severity from 0 to 10.
   *
   */
  y(value: number) {
    return this.chartHeight - 20 - (value / 10) * (this.chartHeight - 40);
  }

  /**
   *
   * "x1,y1 x2,y2 ..." for the line, and the same closed at the bottom for the shaded area.
   *
   */
  linePoints() {
    return this.severityPoints().map((p, i) => this.x(i) + ',' + this.y(p.value)).join(' ');
  }

  /**
   *
   * The points for the shaded area under the line.
   *
   */
  areaPoints() {
    const points = this.severityPoints();
    if (points.length == 0) {
      return '';
    }
    const bottom = this.chartHeight - 20;
    return this.x(0) + ',' + bottom + ' ' + this.linePoints() + ' ' + this.x(points.length - 1) + ',' + bottom;
  }

  /**
   *
   * A short sentence for screen readers instead of the drawing.
   *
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
