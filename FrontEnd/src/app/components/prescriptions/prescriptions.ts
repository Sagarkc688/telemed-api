import { Component, Input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TelemedApi } from '../../services/telemed-api';

/**
 * List of prescriptions for one consultation, with add, edit and delete for doctors.
 */
@Component({
  selector: 'app-prescriptions',
  imports: [ReactiveFormsModule],
  templateUrl: './prescriptions.html',
  styleUrl: './prescriptions.css'
})
export class Prescriptions {
  /**
   * IN: which consultation, and whether this user may change prescriptions (doctor only)
   */
  @Input({ required: true }) consultationId: string = '';
  /** true for doctors: shows the add, edit and delete buttons. */
  @Input() canEdit: boolean = false;

  /** Prescriptions. */
  prescriptions: any[] = [];
  /** Loading. */
  loading: boolean = true;

  /** Mode. */
  mode: '' | 'add' | 'edit' = '';
  /** Editing id. */
  editingId: string | null = null;
  /** Deleting id. */
  deletingId: string | null = null;
  /** Prescription form. */
  prescriptionForm: any;
  /** Saving. */
  saving: boolean = false;
  /** Message. */
  message: string = '';
  /** Error message. */
  errorMessage: string = '';

  /**
   * suggestions only - the doctor can type anything
   */
  frequencies = ['Once a day', 'Twice a day', 'Three times a day', 'Four times a day', 'When needed'];

  /** Angular injects the services this class uses. */
  constructor(private formBuilder: FormBuilder, private telemedApi: TelemedApi) {}

  /** Angular lifecycle hook (ngOnInit). */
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
   * GET all - FE17 style: the sub-documents come from their own endpoint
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

  /** Is invalid. */
  isInvalid(control: string) {
    return this.prescriptionForm.controls[control].invalid &&
           this.prescriptionForm.controls[control].touched;
  }

  /** Start add. */
  startAdd() {
    this.clearMessages();
    this.mode = 'add';
    this.editingId = null;
    this.prescriptionForm.reset({ medicine: '', dosage: '', frequency: '', duration_days: 7 });
  }

  /**
   * GET one - always edit the latest saved copy from the database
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

  /** Save. */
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

  /** Confirm delete. */
  confirmDelete(prescriptionId: string) {
    this.saving = true;
    this.telemedApi.deletePrescription(this.consultationId, prescriptionId).subscribe({
      next: () => this.finished('Prescription removed.'),
      error: (error) => this.failed(error)
    });
  }

  /** Cancel. */
  cancel() {
    this.mode = '';
    this.editingId = null;
  }

  /** Finished. */
  private finished(message: string) {
    this.saving = false;
    this.mode = '';
    this.editingId = null;
    this.deletingId = null;
    this.message = message;
    this.loadPrescriptions();         // reload from the API so the list is always correct
  }

  /** Failed. */
  private failed(error: any) {
    this.saving = false;
    this.errorMessage = error.error?.error || error.error?.message ||
                        'Sorry, something went wrong. Please try again.';
  }

  /** Clear messages. */
  private clearMessages() {
    this.message = '';
    this.errorMessage = '';
  }
}