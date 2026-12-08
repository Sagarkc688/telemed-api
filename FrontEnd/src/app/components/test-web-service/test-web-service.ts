import { Component } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { TelemedApi } from '../../services/telemed-api';
import { Auth } from '../../services/auth';
import { toIsoDate } from '../../shared/booking-options';

/**
 *
 * One line in the test report.
 *
 */
/**
 *
 * One row in the test report.
 *
 */
interface TestResult {
  /**
   *
   * Which part is being tested (Public, Patient, Doctor, Admin).
   *
   */
  group: string;

  /**
   *
   * What the test checks.
   *
   */
  name: string;

  /**
   *
   * The API call used, e.g. GET /doctors.
   *
   */
  endpoint: string;

  /**
   *
   * True = PASS, false = FAIL.
   *
   */
  pass: boolean;

  /**
   *
   * Extra information shown in the report.
   *
   */
  detail: string;
}

/**
 *
 * FE19: a custom test framework for our Web Service (TelemedApi).
 *
 */
@Component({
  selector: 'app-test-web-service',
  imports: [],
  templateUrl: './test-web-service.html',
  styleUrl: './test-web-service.css'
})
export class TestWebService {
  /**
   *
   * Every test result, shown in the report table.
   *
   */
  results: TestResult[] = [];

  /**
   *
   * True while the tests are running.
   *
   */
  running: boolean = false;

  /**
   *
   * True once every test has run.
   *
   */
  finished: boolean = false;

  /**
   *
   * The id of the test appointment created during the tests.
   *
   */
  private testId: string = '';

  /**
   *
   * Gets the API and Auth services.
   *
   */
  constructor(private telemedApi: TelemedApi, private auth: Auth) {}

  /**
   *
   * How many tests passed.
   *
   */
  passedCount() {
    return this.results.filter(r => r.pass).length;
  }

  // ===== RUN EVERYTHING, IN ORDER =====

  /**
   *
   * Runs every test in order (public, patient, doctor, feedback, admin), then logs out.
   *
   */
  async runAll() {
    this.results = [];
    this.running = true;
    this.finished = false;
    this.auth.clearToken();               // start logged out

    try {
      await this.publicTests();
      await this.patientTests();
      await this.doctorTests();
      await this.feedbackTests();
      await this.adminTests();
    } catch (error: any) {
      this.record('Test run', 'Stopped early', '-', false, 'Unexpected error: ' + (error?.message || error));
    } finally {
      // log out properly (token blacklisted) so the tests leave nothing behind
      if (this.auth.getToken()) {
        try { await firstValueFrom(this.auth.logout()); } catch { this.auth.clearToken(); }
      }
      this.running = false;
      this.finished = true;
    }
  }

  // ===== 1. PUBLIC (no login) =====

  /**
   *
   * Tests the public doctor endpoints (no login needed).
   *
   */
  private async publicTests() {
    const g = 'Doctors (public)';

    const doctors = await this.check(g, 'All doctors are returned', 'GET /doctors',
      this.telemedApi.getDoctors(),
      r => Array.isArray(r) && r.length > 0 && !!r[0].doctor_id,
      r => r.length + ' doctors');

    await this.check(g, 'Specialty filter', 'GET /doctors?specialty=Cardiology',
      this.telemedApi.getDoctors({ specialty: 'Cardiology' }),
      r => r.length > 0 && r.every((d: any) => d.specialty == 'Cardiology'),
      r => r.length + ' cardiologists');

    await this.check(g, 'Town + accepting filters together', 'GET /doctors?city=Belfast&accepting=true',
      this.telemedApi.getDoctors({ city: 'Belfast', accepting: 'true' }),
      r => r.every((d: any) => d.clinic.city == 'Belfast' && d.accepting_patients),
      r => r.length + ' doctors in Belfast taking patients');

    if (doctors) {
      await this.check(g, 'One doctor by id', 'GET /doctors/<id>',
        this.telemedApi.getDoctor(doctors[0]._id),
        r => r.doctor_id == doctors[0].doctor_id,
        r => r.name);
    }

    await this.checkError(g, 'An invalid id is rejected', 'GET /doctors/abc',
      this.telemedApi.getDoctor('abc'), 400);

    await this.check(g, 'Nearby doctors, nearest first', 'GET /doctors/nearby?lat&lng&distance',
      this.telemedApi.getNearbyDoctors(54.597, -5.930, 25),
      r => r.every((d: any, i: number) => i == 0 || d.distance_km >= r[i - 1].distance_km),
      r => r.length + ' doctors within 25 km of Belfast');

    await this.checkError('Security', 'Appointments need a login', 'GET /consultations (no token)',
      this.telemedApi.getConsultations(1, 5), 401);

    await this.checkError('Security', 'A wrong password is refused', 'GET /login',
      this.auth.login('sarah', 'wrong-password'), 401);
  }

  // ===== 2. PATIENT =====

  /**
   *
   * Logs in as a patient and tests booking, symptoms, rescheduling and what a patient is not allowed to do.
   *
   */
  private async patientTests() {
    const g = 'Patient (sarah)';
    await this.login(g, 'sarah', 'patient123', 'patient');

    await this.check(g, 'Only my own appointments, max 5 per page', 'GET /consultations?pn=1&ps=5',
      this.telemedApi.getConsultations(1, 5),
      r => r.length <= 5 && r.every((c: any) => c.patient.contact.email == this.auth.user().email),
      r => r.length + ' appointments, all Sarah\'s');

    // book 30 days ahead with Dr Wilson (D101)
    const future = toIsoDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
    const booked = await this.check(g, 'Book an appointment', 'POST /consultations',
      this.telemedApi.bookConsultation({
        patient_name: 'Test Patient', patient_email: this.auth.user().email,
        doctor_id: 'D101', date: future, time_slot: '10:00', type: 'video'
      }),
      r => !!r.url);
    if (!booked) {
      return;                              // nothing else can run without the test appointment
    }
    this.testId = booked.url.split('/').pop();   // the new id is the last part of the URL

    await this.check(g, 'Read the new appointment', 'GET /consultations/<id>',
      this.telemedApi.getConsultation(this.testId),
      r => r.appointment.status == 'booked' && r.doctor.doctor_id == 'D101',
      r => r.appointment.date + ' ' + r.appointment.time_slot);

    await this.check(g, 'Add a symptom', 'POST /consultations/<id>/symptoms',
      this.telemedApi.addSymptom(this.testId, { name: 'Headache', severity: 3, duration_days: 2 }),
      r => r.symptom?.name == 'Headache',
      r => 'urgency now ' + r.urgency_level);

    await this.check(g, 'An emergency symptom gives a 999 warning', 'POST /consultations/<id>/symptoms',
      this.telemedApi.addSymptom(this.testId, { name: 'Chest pain', severity: 9, duration_days: 1 }),
      r => !!r.warning,
      r => r.warning);

    await this.check(g, 'Reschedule', 'PUT /consultations/<id>',
      this.telemedApi.updateConsultation(this.testId, { time_slot: '11:30' }),
      r => !!r.url);

    await this.check(g, 'The new time is saved', 'GET /consultations/<id>',
      this.telemedApi.getConsultation(this.testId),
      r => r.appointment.time_slot == '11:30');

    await this.checkError(g, 'Feedback refused before it is completed', 'POST /consultations/<id>/feedback',
      this.telemedApi.addFeedback(this.testId, { rating: 5 }), 400);

    await this.checkError('Security', 'Patients cannot see analytics', 'GET /analytics/monthly',
      this.telemedApi.getMonthly(), 403);
  }

  // ===== 3. DOCTOR =====

  /**
   *
   * Logs in as a doctor and tests notes, prescriptions, working days and what a doctor is not allowed to do.
   *
   */
  private async doctorTests() {
    if (!this.testId) return;
    const g = 'Doctor (drwilson)';
    await this.login(g, 'drwilson', 'doctor123', 'doctor');

    const added = await this.check(g, 'Add a prescription', 'POST /consultations/<id>/prescriptions',
      this.telemedApi.addPrescription(this.testId,
        { medicine: 'Paracetamol', dosage: '500mg', frequency: 'Four times a day', duration_days: 5 }),
      r => !!r.url);
    const pid = added?.url.split('/').pop();

    if (pid) {
      await this.check(g, 'The prescription is in the list', 'GET /consultations/<id>/prescriptions',
        this.telemedApi.getPrescriptions(this.testId),
        r => r.some((p: any) => p._id == pid));

      await this.check(g, 'Read one prescription', 'GET /consultations/<id>/prescriptions/<p_id>',
        this.telemedApi.getPrescription(this.testId, pid),
        r => r.medicine == 'Paracetamol');

      await this.check(g, 'Edit the prescription', 'PUT /consultations/<id>/prescriptions/<p_id>',
        this.telemedApi.updatePrescription(this.testId, pid, { duration_days: 7 }),
        r => !!r.url);

      await this.check(g, 'The edit is saved', 'GET /consultations/<id>/prescriptions/<p_id>',
        this.telemedApi.getPrescription(this.testId, pid),
        r => r.duration_days == 7);

      await this.check(g, 'Delete the prescription', 'DELETE /consultations/<id>/prescriptions/<p_id>',
        this.telemedApi.deletePrescription(this.testId, pid),
        r => true);
    }

    await this.check(g, 'Write notes', 'PUT /consultations/<id>/notes',
      this.telemedApi.addNotes(this.testId, { diagnosis: 'Tension headache', notes: 'Automatic test' }),
      r => true);

    await this.check(g, 'Writing notes completes the appointment', 'GET /consultations/<id>',
      this.telemedApi.getConsultation(this.testId),
      r => r.appointment.status == 'completed' && r.consultation_notes?.diagnosis == 'Tension headache');

    // send my CURRENT days back, so nothing really changes
    const doctors = await firstValueFrom(this.telemedApi.getDoctors());
    const me = doctors.find((d: any) => d.doctor_id == 'D101');
    await this.check(g, 'Update my working days', 'PUT /doctors/availability',
      this.telemedApi.updateAvailability({
        available_days: me.available_days.join(','),
        accepting_patients: String(me.accepting_patients)
      }),
      r => r.doctor_id == 'D101');

    await this.checkError('Security', 'Doctors cannot delete appointments', 'DELETE /consultations/<id>',
      this.telemedApi.deleteConsultation(this.testId), 403);
  }

  // ===== 4. PATIENT FEEDBACK =====

  /**
   *
   * Tests feedback: it works once on a completed appointment and is refused the second time (409).
   *
   */
  private async feedbackTests() {
    if (!this.testId) return;
    const g = 'Patient feedback';
    await this.login(g, 'sarah', 'patient123', 'patient');

    await this.check(g, 'Leave 5-star feedback', 'POST /consultations/<id>/feedback',
      this.telemedApi.addFeedback(this.testId, { rating: 5, comment: 'Automatic test' }),
      r => r.feedback?.rating == 5);

    await this.checkError(g, 'Feedback can only be given once', 'POST /consultations/<id>/feedback',
      this.telemedApi.addFeedback(this.testId, { rating: 1 }), 409);
  }

  // ===== 5. ADMIN =====

  /**
   *
   * Logs in as admin and tests the analytics, managing doctors and deleting the test appointment.
   *
   */
  private async adminTests() {
    const g = 'Admin';
    await this.login(g, 'admin', 'admin123', 'admin');

    await this.check(g, 'Analytics: consultations per month', 'GET /analytics/monthly',
      this.telemedApi.getMonthly(), r => Array.isArray(r) && r.length > 0, r => r.length + ' months');
    await this.check(g, 'Analytics: doctor ratings', 'GET /analytics/doctor-ratings',
      this.telemedApi.getDoctorRatings(), r => Array.isArray(r), r => r.length + ' doctors rated');
    await this.check(g, 'Analytics: top symptoms (max 5)', 'GET /analytics/top-symptoms',
      this.telemedApi.getTopSymptoms(), r => r.length <= 5, r => r.map((s: any) => s.symptom).join(', '));
    await this.check(g, 'Analytics: top medicines with filter + limit', 'GET /analytics/top-medicines?specialty=Cardiology&limit=3',
      this.telemedApi.getTopMedicines('Cardiology', 3), r => r.length <= 3, r => r.length + ' medicines');
    await this.check(g, 'Analytics: peak times', 'GET /analytics/peak-times',
      this.telemedApi.getPeakTimes(), r => !!r.busiest_days && !!r.busiest_time_slots);

    // add, edit and delete a TEST doctor
    const newDoctor = await this.check(g, 'Add a doctor', 'POST /doctors',
      this.telemedApi.addDoctor({ name: 'Dr Test Doctor', specialty: 'Cardiology', city: 'Newry', years_experience: 3 }),
      r => !!r.doctor_id, r => 'new id ' + r.doctor_id);
    if (newDoctor) {
      const all = await firstValueFrom(this.telemedApi.getDoctors());
      const created = all.find((d: any) => d.doctor_id == newDoctor.doctor_id);
      await this.check(g, 'Edit the doctor', 'PUT /doctors/<id>',
        this.telemedApi.updateDoctor(created._id, { years_experience: 4 }), r => !!r.url);
      await this.check(g, 'The edit is saved', 'GET /doctors/<id>',
        this.telemedApi.getDoctor(created._id), r => r.years_experience == 4);
      await this.check(g, 'Delete the doctor', 'DELETE /doctors/<id>',
        this.telemedApi.deleteDoctor(created._id), r => true);
      await this.checkError(g, 'The deleted doctor is gone', 'GET /doctors/<id>',
        this.telemedApi.getDoctor(created._id), 404);
    }

    // clean up the test appointment
    if (this.testId) {
      await this.check(g, 'Delete the test appointment', 'DELETE /consultations/<id>',
        this.telemedApi.deleteConsultation(this.testId), r => true);
      await this.checkError(g, 'The deleted appointment is gone', 'GET /consultations/<id>',
        this.telemedApi.getConsultation(this.testId), 404);
    }
  }

  // ===== HELPERS =====

  /**
   *
   * Logs in as a test user and records whether it worked.
   *
   * @param group The test group (Public, Patient, Doctor or Admin).
   * @param username The username.
   * @param password The password.
   * @param role The role the logged-in user should have.
   *
   */
  private async login(group: string, username: string, password: string, role: string) {
    await this.check(group, 'Log in as ' + username, 'GET /login (Basic Auth)',
      this.auth.login(username, password),
      () => this.auth.user()?.role == role,
      () => 'token received, role = ' + role);
  }

  /**
   *
   * Call the API and decide PASS/FAIL with "test" - returns the response (or null).
   *
   * @param group The test group (Public, Patient, Doctor or Admin).
   * @param name What the test checks.
   * @param endpoint The API call being tested.
   * @param call The API request to run.
   * @param test Checks the answer and returns true for PASS.
   *
   */
  private async check(group: string, name: string, endpoint: string, call: Observable<any>,
                      test: (response: any) => boolean, detail?: (response: any) => string) {
    try {
      const response = await firstValueFrom(call);     // wait for the answer
      const pass = test(response);
      this.record(group, name, endpoint, pass,
                  pass ? (detail ? detail(response) : '') : 'Unexpected response');
      return response;
    } catch (error: any) {
      this.record(group, name, endpoint, false, this.describe(error));
      return null;
    }
  }

  /**
   *
   * Call the API and PASS only if it fails with the expected status (e.g. 401, 403, 404, 409).
   *
   * @param group The test group (Public, Patient, Doctor or Admin).
   * @param name What the test checks.
   * @param endpoint The API call being tested.
   * @param call The API request to run.
   * @param expectedStatus The HTTP error code the API should return, e.g. 403.
   *
   */
  private async checkError(group: string, name: string, endpoint: string,
                           call: Observable<any>, expectedStatus: number) {
    try {
      await firstValueFrom(call);
      this.record(group, name, endpoint, false, 'Expected HTTP ' + expectedStatus + ' but it succeeded');
    } catch (error: any) {
      this.record(group, name, endpoint, error.status == expectedStatus, this.describe(error));
    }
  }

  /**
   *
   * Turns an HTTP error into a short readable message.
   *
   * @param error The error returned by the API.
   *
   */
  private describe(error: any) {
    return 'HTTP ' + error.status + ' ' + (error.error?.error || error.error?.message || '');
  }

  /**
   *
   * Adds one PASS or FAIL row to the report.
   *
   * @param group The test group (Public, Patient, Doctor or Admin).
   * @param name What the test checks.
   * @param endpoint The API call being tested.
   * @param pass True if the test passed.
   * @param detail Extra information shown in the report.
   *
   */
  private record(group: string, name: string, endpoint: string, pass: boolean, detail: string) {
    this.results.push({ group, name, endpoint, pass, detail });
  }
}