import { Component, Input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TelemedApi } from '../../services/telemed-api';

@Component({
  selector: 'app-prescriptions',
  imports: [ReactiveFormsModule],
  templateUrl: './prescriptions.html',
  styleUrl: './prescriptions.css'
})
export class Prescriptions {
  // IN: which consultation, and whether this user may change prescriptions (doctor only)
  @Input({ required: true }) consultationId: string = '';
  @Input() canEdit: boolean = false;

  prescriptions: any[] = [];
  loading: boolean = true;

  mode: '' | 'add' | 'edit' = '';
  editingId: string | null = null;
  deletingId: string | null = null;
  prescriptionForm: any;
  saving: boolean = false;
  message: string = '';
  errorMessage: string = '';

  // suggestions only - the doctor can type anything
  frequencies = ['Once a day', 'Twice a day', 'Three times a day', 'Four times a day', 'When needed'];

  constructor(private formBuilder: FormBuilder, private telemedApi: TelemedApi) {}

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

  // GET all - FE17 style: the sub-documents come from their own endpoint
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

  isInvalid(control: string) {
    return this.prescriptionForm.controls[control].invalid &&
           this.prescriptionForm.controls[control].touched;
  }

  startAdd() {
    this.clearMessages();
    this.mode = 'add';
    this.editingId = null;
    this.prescriptionForm.reset({ medicine: '', dosage: '', frequency: '', duration_days: 7 });
  }

  // GET one - always edit the latest saved copy from the database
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

  confirmDelete(prescriptionId: string) {
    this.saving = true;
    this.telemedApi.deletePrescription(this.consultationId, prescriptionId).subscribe({
      next: () => this.finished('Prescription removed.'),
      error: (error) => this.failed(error)
    });
  }

  cancel() {
    this.mode = '';
    this.editingId = null;
  }

  private finished(message: string) {
    this.saving = false;
    this.mode = '';
    this.editingId = null;
    this.deletingId = null;
    this.message = message;
    this.loadPrescriptions();         // reload from the API so the list is always correct
  }

  private failed(error: any) {
    this.saving = false;
    this.errorMessage = error.error?.error || error.error?.message ||
                        'Sorry, something went wrong. Please try again.';
  }

  private clearMessages() {
    this.message = '';
    this.errorMessage = '';
  }
}