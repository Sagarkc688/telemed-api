import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

/**
 * Every call to the Flask API (doctors, consultations, prescriptions, admin and analytics).
 */
@Injectable({ providedIn: 'root' })
export class TelemedApi {
  /**
   * where the Flask API lives (CW1)
   */
  private apiUrl = 'http://localhost:5001/api/v1.0';

  /** Angular injects the services this class uses. */
  constructor(private http: HttpClient) {}

  // ===== HELPERS =====

  /**
   * turns an object into form data (the API reads request.form), skipping empty values
   */
  private toFormData(values: any) {
    const formData = new FormData();
    for (const key in values) {
      const value = values[key];
      if (value !== null && value !== undefined && value !== '') {
        formData.append(key, String(value));
      }
    }
    return formData;
  }

  /**
   * turns an object into querystring parameters, skipping empty values
   * e.g. { specialty: 'Cardiology', city: '' } -> ?specialty=Cardiology
   */
  private toParams(values: any) {
    let params = new HttpParams();
    for (const key in values) {
      const value = values[key];
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(key, value);
      }
    }
    return params;
  }

  // ===== DOCTORS (public) =====

  /**
   * GET /doctors?specialty=Cardiology&city=Belfast&accepting=true  (all filters optional)
   */
  getDoctors(filters: any = {}) {
    return this.http.get<any[]>(this.apiUrl + '/doctors', { params: this.toParams(filters) });
  }

  /**
   * GET /doctors/nearby?lat=54.597&lng=-5.930&distance=25&specialty=Cardiology
   * the API sorts nearest first and adds distance_km to each doctor
   */
  getNearbyDoctors(lat: number, lng: number, distance: number, specialty: string = '', filters: any = {}) {
    // filters = optional extra querystring values, e.g. { name: 'wil', accepting: 'true' }
    const params = this.toParams({ lat: lat, lng: lng, distance: distance, specialty: specialty, ...filters });
    return this.http.get<any[]>(this.apiUrl + '/doctors/nearby', { params });
  }

  /**
   * GET /doctors/<_id>  - one doctor by their MongoDB id
   */
  getDoctor(id: string) {
    return this.http.get<any>(this.apiUrl + '/doctors/' + id);
  }

  // ===== CONSULTATIONS (need login - the interceptor adds the token) =====

  /**
   * GET /consultations?pn=1&ps=5 + any of: status, urgency, specialty, symptom, date_from, date_to
   */
  getConsultations(page: number, pageSize: number, filters: any = {}) {
    const params = this.toParams({ pn: page, ps: pageSize, ...filters });
    return this.http.get<any[]>(this.apiUrl + '/consultations', { params });
  }

  /**
   * GET /consultations/<id> - one consultation
   */
  getConsultation(id: string) {
    return this.http.get<any>(this.apiUrl + '/consultations/' + id);
  }

  /**
   * POST /consultations - book (patient)
   */
  bookConsultation(booking: any) {
    const formData = new FormData();
    for (const key of ['patient_name', 'patient_email', 'doctor_id', 'date', 'time_slot', 'type']) {
      formData.append(key, booking[key]);
    }
    return this.http.post<any>(this.apiUrl + '/consultations', formData);
  }

  /**
   * PUT /consultations/<id> - only the fields we send are changed
   * e.g. { date, time_slot, type } to reschedule, or { status: 'cancelled' } to cancel
   */
  updateConsultation(id: string, changes: any) {
    const formData = new FormData();
    for (const key in changes) {
      formData.append(key, changes[key]);
    }
    return this.http.put<any>(this.apiUrl + '/consultations/' + id, formData);
  }

  /**
   * DELETE /consultations/<id> - admin only
   */
  deleteConsultation(id: string) {
    return this.http.delete<any>(this.apiUrl + '/consultations/' + id);
  }

  /**
   * POST /consultations/<id>/symptoms (patient or admin) - 999 warning for emergencies
   */
  addSymptom(consultationId: string, symptom: any) {
    const formData = new FormData();
    formData.append('name', symptom.name);
    formData.append('severity', String(symptom.severity));
    formData.append('duration_days', String(symptom.duration_days));

    return this.http.post<any>(this.apiUrl + '/consultations/' + consultationId + '/symptoms', formData);
  }

  /**
   * POST /consultations/<id>/feedback - rating 1-5, comment (optional, max 500)
   * patient only, completed appointments only, once only (409 if already given)
   */
  addFeedback(consultationId: string, feedback: any) {
    return this.http.post<any>(this.apiUrl + '/consultations/' + consultationId + '/feedback',
                               this.toFormData(feedback));
  }

  // ===== DOCTOR TOOLS (doctor only) =====

  /**
   * PUT /consultations/<id>/notes - diagnosis (required), notes, follow_up_date, urgency_level
   * the API also marks the appointment as completed
   */
  addNotes(consultationId: string, notes: any) {
    return this.http.put<any>(this.apiUrl + '/consultations/' + consultationId + '/notes',
                              this.toFormData(notes));
  }

  /**
   * PUT /doctors/availability - available_days "Mon,Wed,Fri", accepting_patients "true"/"false"
   * the API takes the doctor_id from the token, so doctors can only change their own
   */
  updateAvailability(changes: any) {
    return this.http.put<any>(this.apiUrl + '/doctors/availability', this.toFormData(changes));
  }

  // ===== PRESCRIPTIONS (sub-documents inside a consultation) =====

  /**
   * GET all prescriptions of a consultation (patient, doctor or admin)
   */
  getPrescriptions(consultationId: string) {
    return this.http.get<any[]>(this.apiUrl + '/consultations/' + consultationId + '/prescriptions');
  }

  /**
   * GET one prescription
   */
  getPrescription(consultationId: string, prescriptionId: string) {
    return this.http.get<any>(this.apiUrl + '/consultations/' + consultationId +
                              '/prescriptions/' + prescriptionId);
  }

  /**
   * POST - medicine, dosage, frequency, duration_days (doctor)
   */
  addPrescription(consultationId: string, prescription: any) {
    return this.http.post<any>(this.apiUrl + '/consultations/' + consultationId + '/prescriptions',
                               this.toFormData(prescription));
  }

  /**
   * PUT - only the fields we send are changed (doctor)
   */
  updatePrescription(consultationId: string, prescriptionId: string, changes: any) {
    return this.http.put<any>(this.apiUrl + '/consultations/' + consultationId +
                              '/prescriptions/' + prescriptionId, this.toFormData(changes));
  }

  /**
   * DELETE (doctor)
   */
  deletePrescription(consultationId: string, prescriptionId: string) {
    return this.http.delete<any>(this.apiUrl + '/consultations/' + consultationId +
                                 '/prescriptions/' + prescriptionId);
  }

  // ===== ADMIN: MANAGE DOCTORS (admin only) =====

  /**
   * POST /doctors - name, specialty, city, years_experience, gmc_number (optional)
   */
  addDoctor(doctor: any) {
    return this.http.post<any>(this.apiUrl + '/doctors', this.toFormData(doctor));
  }

  /**
   * PUT /doctors/<_id> - only the fields we send are changed
   */
  updateDoctor(id: string, changes: any) {
    return this.http.put<any>(this.apiUrl + '/doctors/' + id, this.toFormData(changes));
  }

  /**
   * DELETE /doctors/<_id> - the API refuses (409) if the doctor has upcoming appointments
   */
  deleteDoctor(id: string) {
    return this.http.delete<any>(this.apiUrl + '/doctors/' + id);
  }

  // ===== ADMIN ANALYTICS (admin only) =====

  /**
   * GET /analytics/top-symptoms?specialty=Cardiology&limit=5
   */
  getTopSymptoms(specialty: string = '', limit: number = 5) {
    return this.http.get<any[]>(this.apiUrl + '/analytics/top-symptoms',
                                { params: this.toParams({ specialty: specialty, limit: limit }) });
  }

  /**
   * GET /analytics/top-medicines?specialty=Cardiology&limit=5
   */
  getTopMedicines(specialty: string = '', limit: number = 5) {
    return this.http.get<any[]>(this.apiUrl + '/analytics/top-medicines',
                                { params: this.toParams({ specialty: specialty, limit: limit }) });
  }

  /**
   * GET /analytics/doctor-ratings
   */
  getDoctorRatings() {
    return this.http.get<any[]>(this.apiUrl + '/analytics/doctor-ratings');
  }

  /**
   * GET /analytics/monthly
   */
  getMonthly() {
    return this.http.get<any[]>(this.apiUrl + '/analytics/monthly');
  }

  /**
   * GET /analytics/peak-times -> { busiest_days: [...], busiest_time_slots: [...] }
   */
  getPeakTimes() {
    return this.http.get<any>(this.apiUrl + '/analytics/peak-times');
  }
}