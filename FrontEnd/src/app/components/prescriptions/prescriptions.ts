import { Component, Input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TelemedApi } from '../../services/telemed-api';

/**
 *
 * List of prescriptions for one consultation, with add, edit and delete for doctors.
 *
 */
@Component({
  selector: 'app-prescriptions',
  imports: [ReactiveFormsModule],
  templateUrl: './prescriptions.html',
  styleUrl: './prescriptions.css'
})
export class Prescriptions {
  /**
   *
   * IN: which consultation, and whether this user may change prescriptions (doctor only).
   *
   */
  @Input({ required: true }) consultationId: string = '';

  /**
   *
   * True for doctors: shows the add, edit and delete buttons.
   *
   */
  @Input() canEdit: boolean = false;

  /**
   *
   * The prescriptions of this consultation.
   *
   */
  prescriptions: any[] = [];

  /**
   *
   * True while the data is loading from the API, so a spinner can be shown.
   *
   */
  loading: boolean = true;

  /**
   *
   * Which form is open: add or edit ('' means none).
   *
   */
  mode: '' | 'add' | 'edit' = '';

  /**
   *
   * The id of the prescription being edited.
   *
   */
  editingId: string | null = null;

  /**
   *
   * The id of the prescription waiting for delete confirmation.
   *
   */
  deletingId: string | null = null;

  /**
   *
   * The add / edit form: medicine, dosage, frequency and days.
   *
   */
  prescriptionForm: any;

  /**
   *
   * True while a request is being sent, so the button is disabled and cannot be pressed twice.
   *
   */
  saving: boolean = false;

  /**
   *
   * Success message shown after something has been saved.
   *
   */
  message: string = '';

  /**
   *
   * Error message shown when the API call fails (empty means no error).
   *
   */
  errorMessage: string = '';

  /**
   *
   * Suggestions only - the doctor can type anything.
   *
   */
  frequencies = ['Once a day', 'Twice a day', 'Three times a day', 'Four times a day', 'When needed'];

  /**
   *
   * Gets the form builder and the API service.
   *
   */
  constructor(private formBuilder: FormBuilder, private telemedApi: TelemedApi) {}

  /**
   *
   * Builds the form and loads the prescriptions.
   *
   */
  ngOnInit() {
    // the same rules as the API
    this.prescriptionForm = this.formBuilder.group({
      medicine: ['', [Validators.required, Validators.maxLength(80)]],
      dosage: ['', [Validators.required, Validators.maxLength(40)]],
      frequency: ['', [Validators.required, Validators.maxLength(40)]],
      duration_days: [7, [Validators.required, Validators.min(1), Validators.max(365)]]
    });
    this.loadPrescriptions();
  }

  /**
   *
   * GET all - FE17 style: the sub-documents come from their own endpoint.
   *
   */
  loadPrescriptions() {
    this.telemedApi.getPrescriptions(this.consultationId).subscribe({
      next: (data) => {
        this.prescriptions = data;
        this.loading = false;
      },
      error: () => {
        this.errorMessage = "Sorry, we couldn't load the prescriptions.";
        this.loading = false;
      }
    });
  }

  /**
   *
   * Checks whether a form field should show its error message (it is invalid and has been touched).
   *
   * @param control The form control to check.
   *
   */
  isInvalid(control: string) {
    return this.prescriptionForm.controls[control].invalid &&
           this.prescriptionForm.controls[control].touched;
  }

  /**
   *
   * Opens an empty form to add a prescription.
   *
   */
  startAdd() {
    this.clearMessages();
    this.mode = 'add';
    this.editingId = null;
    this.prescriptionForm.reset({ medicine: '', dosage: '', frequency: '', duration_days: 7 });
  }

  /**
   *
   * GET one - always edit the latest saved copy from the database.
   *
   * @param prescription Medicine, dosage, frequency and duration_days.
   *
   */
  startEdit(prescription: any) {
    this.clearMessages();
    this.telemedApi.getPrescription(this.consultationId, prescription._id).subscribe({
      next: (fresh) => {
        this.mode = 'edit';
        this.editingId = fresh._id;
        this.prescriptionForm.reset({
          medicine: fresh.medicine,
          dosage: fresh.dosage,
          frequency: fresh.frequency,
          duration_days: fresh.duration_days
        });
      },
      error: (error) => this.failed(error)
    });
  }

  /**
   *
   * Adds (POST) or updates (PUT) the prescription.
   *
   */
  save() {
    if (this.prescriptionForm.invalid) {
      this.prescriptionForm.markAllAsTouched();
      return;
    }
    this.saving = true;
    const values = this.prescriptionForm.value;

    if (this.mode == 'add') {
      this.telemedApi.addPrescription(this.consultationId, values).subscribe({
        next: () => this.finished('Prescription added.'),
        error: (error) => this.failed(error)
      });
    } else {
      this.telemedApi.updatePrescription(this.consultationId, this.editingId!, values).subscribe({
        next: () => this.finished('Prescription updated.'),
        error: (error) => this.failed(error)
      });
    }
  }

  /**
   *
   * Deletes the prescription (DELETE) after confirmation.
   *
   * @param prescriptionId The id of the prescription.
   *
   */
  confirmDelete(prescriptionId: string) {
    this.saving = true;
    this.telemedApi.deletePrescription(this.consultationId, prescriptionId).subscribe({
      next: () => this.finished('Prescription removed.'),
      error: (error) => this.failed(error)
    });
  }

  /**
   *
   * Closes the form without saving.
   *
   */
  cancel() {
    this.mode = '';
    this.editingId = null;
  }

  /**
   *
   * Shows the success message after a request worked and closes the open form.
   *
   * @param message The message to show.
   *
   */
  private finished(message: string) {
    this.saving = false;
    this.mode = '';
    this.editingId = null;
    this.deletingId = null;
    this.message = message;
    this.loadPrescriptions();         // reload from the API so the list is always correct
  }

  /**
   *
   * Shows the API's error message after a request failed.
   *
   * @param error The error returned by the API.
   *
   */
  private failed(error: any) {
    this.saving = false;
    this.errorMessage = error.error?.error || error.error?.message ||
                        'Sorry, something went wrong. Please try again.';
  }

  /**
   *
   * Clears any old success or error message before a new action starts.
   *
   */
  private clearMessages() {
    this.message = '';
    this.errorMessage = '';
  }
}