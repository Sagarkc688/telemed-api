import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AgGridAngular } from 'ag-grid-angular';
import { AllCommunityModule, ColDef, ModuleRegistry, provideGlobalGridOptions } from 'ag-grid-community';
import { TelemedApi } from '../../services/telemed-api';

// FE18: register the free AG Grid features and use the classic CSS themes
ModuleRegistry.registerModules([AllCommunityModule]);
provideGlobalGridOptions({ theme: 'legacy' });

/**
 * Admin page to add, edit and delete doctors, using an AG Grid table (FE18).
 */
@Component({
  selector: 'app-manage-doctors',
  imports: [RouterModule, ReactiveFormsModule, AgGridAngular],
  templateUrl: './manage-doctors.html',
  styleUrl: './manage-doctors.css'
})
export class ManageDoctors {
  /**
   * the same lists the API accepts (globals.py in the back end)
   */
  specialties = ['General Practice', 'Dermatology', 'Cardiology',
                 'Paediatrics', 'Mental Health', 'Respiratory'];
  /** Cities. */
  cities = ['Armagh', 'Ballymena', 'Belfast', 'Coleraine',
            'Derry', 'Enniskillen', 'Lisburn', 'Newry'];
  /** Week days. */
  weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  /**
   * ===== FE18: the grid =====
   * valueGetter reads data that is NOT a top-level field (e.g. clinic.city inside clinic)
   */
  headings: ColDef[] = [
    { field: 'doctor_id', headerName: 'ID', width: 90, maxWidth: 100 },
    // cellRenderer = build what the cell SHOWS (photo + name). textContent is used,
    // never innerHTML, so a name can't inject HTML into the page
    { field: 'name', filter: true, floatingFilter: true, minWidth: 220,
      cellRenderer: (p: any) => this.nameCell(p.data) },
    { field: 'specialty', filter: true, floatingFilter: true, minWidth: 170,
      cellRenderer: (p: any) => this.chipCell(p.value, 'grid-chip') },
    { headerName: 'Town', valueGetter: (p: any) => p.data.clinic.city,
      filter: true, floatingFilter: true },
    { field: 'years_experience', headerName: 'Years', width: 100, maxWidth: 110 },
    { headerName: 'Accepting', valueGetter: (p: any) => p.data.accepting_patients ? 'Yes' : 'No',
      filter: true, floatingFilter: true, width: 140, maxWidth: 160,
      cellRenderer: (p: any) => this.chipCell(p.value == 'Yes' ? '✓ Yes' : '✕ No',
                                              p.value == 'Yes' ? 'grid-yes' : 'grid-no') },
    { headerName: 'Days', valueGetter: (p: any) => this.sortDays(p.data.available_days).join(', '),
      sortable: false, minWidth: 180 }
  ];
  /**
   * every column shares the spare width, and can be resized by dragging
   */
  defaultColDef: ColDef = { flex: 1, minWidth: 90, resizable: true };

  /** Doctors. */
  doctors: any[] = [];
  /** Pagination. */
  pagination = true;
  /** Pagination page size. */
  paginationPageSize = 10;
  /** Pagination page size selector. */
  paginationPageSizeSelector = [10, 25, 50];

  /**
   * ===== the selected doctor and the form =====
   */
  selected: any = null;
  /** Mode. */
  mode: '' | 'add' | 'edit' | 'delete' = '';
  /** Doctor form. */
  doctorForm: any;
  /** Selected days. */
  selectedDays: string[] = [];

  /** Loading. */
  loading: boolean = true;
  /** Saving. */
  saving: boolean = false;
  /** Message. */
  message: string = '';
  /** Error message. */
  errorMessage: string = '';

  /** Angular injects the services this class uses. */
  constructor(private formBuilder: FormBuilder, private telemedApi: TelemedApi) {}

  /** Angular lifecycle hook (ngOnInit). */
  ngOnInit() {
    // FE15: FormBuilder with the SAME rules the API checks
    this.doctorForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      specialty: ['', Validators.required],
      city: ['', Validators.required],
      years_experience: [0, [Validators.required, Validators.min(0), Validators.max(60)]],
      gmc_number: ['', Validators.pattern(/^\d{7}$/)],     // empty, or exactly 7 digits
      accepting_patients: ['true']
    });
    this.loadDoctors();
  }

  /**
   * GET /doctors -> fill the grid
   */
  loadDoctors() {
    this.loading = true;
    this.telemedApi.getDoctors().subscribe({
      next: (data) => {
        this.doctors = data;
        this.loading = false;
        // keep the selected doctor up to date after an edit
        if (this.selected) {
          this.selected = this.doctors.find(d => d._id == this.selected._id) || null;
        }
      },
      error: () => {
        this.errorMessage = "Sorry, we couldn't load the doctors.";
        this.loading = false;
      }
    });
  }

  /**
   * ===== cells made by hand (safe: textContent only) =====
   */
  nameCell(doctor: any) {
    const cell = document.createElement('span');
    cell.className = 'grid-name';
    const photo = document.createElement('img');
    photo.src = 'images/doctors/' + doctor.doctor_id + '.jpg';
    photo.alt = '';
    photo.onerror = () => photo.src = 'images/avatar-placeholder.svg';
    const text = document.createElement('span');
    text.textContent = doctor.name;
    cell.append(photo, text);
    return cell;
  }

  /** Chip cell. */
  chipCell(text: string, className: string) {
    const chip = document.createElement('span');
    chip.className = className;
    chip.textContent = text;
    return chip;
  }

  /**
   * ===== numbers for the summary tiles =====
   */
  acceptingCount() {
    return this.doctors.filter(d => d.accepting_patients).length;
  }

  /** Town count. */
  townCount() {
    return new Set(this.doctors.map(d => d.clinic.city)).size;    // Set removes duplicates
  }

  /** Average years. */
  averageYears() {
    if (this.doctors.length == 0) {
      return 0;
    }
    return Math.round(this.doctors.reduce((sum, d) => sum + d.years_experience, 0) / this.doctors.length);
  }

  /**
   * bring the card or form into view after a click (it opens below the grid)
   */
  private scrollTo(id: string) {
    setTimeout(() => {
      const element = document.getElementById(id);
      element?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      element?.focus({ preventScroll: true });     // keyboard + screen reader users go there too
    });
  }

  /**
   * ===== picking a doctor in the grid =====
   */
  selectDoctor(doctor: any) {
    this.selected = doctor;
    this.mode = '';
    this.clearMessages();
    this.scrollTo('selected-card');
  }

  /**
   * mouse users click a row...
   */
  onRowClicked(event: any) {
    this.selectDoctor(event.data);
  }

  /**
   * ...keyboard users move with the arrow keys and press Enter (accessibility)
   */
  onCellKeyDown(event: any) {
    if ((event.event as KeyboardEvent).key == 'Enter') {
      this.selectDoctor(event.data);
    }
  }

  /**
   * ===== opening the form =====
   */
  startAdd() {
    this.selected = null;
    this.mode = 'add';
    this.clearMessages();
    this.doctorForm.reset({ name: '', specialty: '', city: '', years_experience: 0,
                            gmc_number: '', accepting_patients: 'true' });
    this.scrollTo('doctor-form');
  }

  /** Start edit. */
  startEdit() {
    this.mode = 'edit';
    this.clearMessages();
    this.doctorForm.reset({
      name: this.selected.name,
      specialty: this.selected.specialty,
      city: this.selected.clinic.city,
      years_experience: this.selected.years_experience,
      gmc_number: '',
      accepting_patients: String(this.selected.accepting_patients)
    });
    this.selectedDays = [...this.selected.available_days];
    this.scrollTo('doctor-form');
  }

  /** Toggle day. */
  toggleDay(day: string) {
    this.selectedDays = this.selectedDays.includes(day)
      ? this.selectedDays.filter(d => d != day)
      : [...this.selectedDays, day];
  }

  /**
   * ["Wed", "Mon"] -> ["Mon", "Wed"]
   */
  sortDays(days: string[]) {
    return this.weekDays.filter(day => days.includes(day));
  }

  /** Is invalid. */
  isInvalid(control: string) {
    return this.doctorForm.controls[control].invalid &&
           this.doctorForm.controls[control].touched;
  }

  /**
   * ===== saving =====
   */
  save() {
    if (this.doctorForm.invalid) {
      this.doctorForm.markAllAsTouched();
      return;
    }
    this.saving = true;
    const values = this.doctorForm.value;

    if (this.mode == 'add') {
      // POST - the API makes the new id (e.g. D124) and the clinic from the town
      const newDoctor = { name: values.name, specialty: values.specialty, city: values.city,
                          years_experience: values.years_experience, gmc_number: values.gmc_number };
      this.telemedApi.addDoctor(newDoctor).subscribe({
        next: (response) => this.finished('Doctor added with ID ' + response.doctor_id + '.'),
        error: (error) => this.failed(error)
      });
    } else {
      // PUT - send everything that can be changed
      const changes: any = { name: values.name, specialty: values.specialty, city: values.city,
                             years_experience: values.years_experience,
                             accepting_patients: values.accepting_patients };
      if (this.selectedDays.length > 0) {
        changes.available_days = this.sortDays(this.selectedDays).join(',');   // "Mon,Wed,Fri"
      }
      this.telemedApi.updateDoctor(this.selected._id, changes).subscribe({
        next: () => this.finished('Changes saved.'),
        error: (error) => this.failed(error)
      });
    }
  }

  /**
   * DELETE
   */
  confirmDelete() {
    this.saving = true;
    this.telemedApi.deleteDoctor(this.selected._id).subscribe({
      next: () => {
        this.selected = null;
        this.finished('Doctor deleted.');
      },
      error: (error) => this.failed(error)
    });
  }

  /** Finished. */
  private finished(message: string) {
    this.saving = false;
    this.mode = '';
    this.message = message;
    this.loadDoctors();            // refresh the grid from the database
  }

  /** Failed. */
  private failed(error: any) {
    this.saving = false;
    // show the API's own message, e.g. "Doctor has 3 upcoming appointments..."
    this.errorMessage = error.error?.error || error.error?.message ||
                        'Sorry, something went wrong. Please try again.';
  }

  /** Clear messages. */
  private clearMessages() {
    this.message = '';
    this.errorMessage = '';
  }
}