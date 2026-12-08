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
 *
 * Admin page to add, edit and delete doctors, using an AG Grid table (FE18).
 *
 */
@Component({
  selector: 'app-manage-doctors',
  imports: [RouterModule, ReactiveFormsModule, AgGridAngular],
  templateUrl: './manage-doctors.html',
  styleUrl: './manage-doctors.css'
})
export class ManageDoctors {
  /**
   *
   * The same lists the API accepts (globals.py in the back end).
   *
   */
  specialties = ['General Practice', 'Dermatology', 'Cardiology',
                 'Paediatrics', 'Mental Health', 'Respiratory'];

  /**
   *
   * The towns that have a clinic, used in the town dropdown.
   *
   */
  cities = ['Armagh', 'Ballymena', 'Belfast', 'Coleraine',
            'Derry', 'Enniskillen', 'Lisburn', 'Newry'];

  /**
   *
   * The days of the week in order, used for the working-day buttons.
   *
   */
  weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // ===== FE18: the grid =====

  /**
   *
   * The grid columns. Name, specialty and accepting use small hand-made cells;
   * town and days are worked out with valueGetter (clinic.city is not a top-level field).
   *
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
   *
   * Every column shares the spare width, and can be resized by dragging.
   *
   */
  defaultColDef: ColDef = { flex: 1, minWidth: 90, resizable: true };

  /**
   *
   * Every doctor, shown in the grid.
   *
   */
  doctors: any[] = [];

  /**
   *
   * Turns on paging in the AG Grid.
   *
   */
  pagination = true;

  /**
   *
   * How many doctors each grid page shows.
   *
   */
  paginationPageSize = 10;

  /**
   *
   * Page sizes the admin can choose from.
   *
   */
  paginationPageSizeSelector = [10, 25, 50];

  // ===== the selected doctor and the form =====

  /**
   *
   * The doctor picked in the grid (null means none).
   *
   */
  selected: any = null;

  /**
   *
   * Which form is open: add, edit or delete ('' means none).
   *
   */
  mode: '' | 'add' | 'edit' | 'delete' = '';

  /**
   *
   * The add / edit form for a doctor.
   *
   */
  doctorForm: any;

  /**
   *
   * The working days currently ticked in the form.
   *
   */
  selectedDays: string[] = [];

  /**
   *
   * True while the data is loading from the API, so a spinner can be shown.
   *
   */
  loading: boolean = true;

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
   * Gets the form builder and the API service.
   *
   */
  constructor(private formBuilder: FormBuilder, private telemedApi: TelemedApi) {}

  /**
   *
   * Builds the form and loads every doctor.
   *
   */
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
   *
   * GET /doctors -> fill the grid.
   *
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

  // ===== cells made by hand (safe: textContent only) =====

  /**
   *
   * Makes the Name cell: the doctor's photo and name (textContent only, so a name cannot inject HTML).
   *
   * @param doctor A doctor from the API.
   *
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

  /**
   *
   * Makes a small coloured chip for a grid cell (using textContent, never innerHTML).
   *
   * @param text The text to show.
   * @param className The CSS class for the chip.
   *
   */
  chipCell(text: string, className: string) {
    const chip = document.createElement('span');
    chip.className = className;
    chip.textContent = text;
    return chip;
  }

  // ===== numbers for the summary tiles =====

  /**
   *
   * How many doctors are taking new patients.
   *
   */
  acceptingCount() {
    return this.doctors.filter(d => d.accepting_patients).length;
  }

  /**
   *
   * How many different towns have a doctor.
   *
   */
  townCount() {
    return new Set(this.doctors.map(d => d.clinic.city)).size;    // Set removes duplicates
  }

  /**
   *
   * The doctors' average years of experience.
   *
   */
  averageYears() {
    if (this.doctors.length == 0) {
      return 0;
    }
    return Math.round(this.doctors.reduce((sum, d) => sum + d.years_experience, 0) / this.doctors.length);
  }

  /**
   *
   * Bring the card or form into view after a click (it opens below the grid).
   *
   * @param id The MongoDB id.
   *
   */
  private scrollTo(id: string) {
    setTimeout(() => {
      const element = document.getElementById(id);
      element?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      element?.focus({ preventScroll: true });     // keyboard + screen reader users go there too
    });
  }

  // ===== picking a doctor in the grid =====

  /**
   *
   * Selects a doctor: shows their card and moves focus to it.
   *
   * @param doctor A doctor from the API.
   *
   */
  selectDoctor(doctor: any) {
    this.selected = doctor;
    this.mode = '';
    this.clearMessages();
    this.scrollTo('selected-card');
  }

  /**
   *
   * Mouse users click a row...
   *
   * @param event The browser event.
   *
   */
  onRowClicked(event: any) {
    this.selectDoctor(event.data);
  }

  /**
   *
   * ...keyboard users move with the arrow keys and press Enter (accessibility).
   *
   * @param event The browser event.
   *
   */
  onCellKeyDown(event: any) {
    if ((event.event as KeyboardEvent).key == 'Enter') {
      this.selectDoctor(event.data);
    }
  }

  // ===== opening the form =====

  /**
   *
   * Opens an empty form to add a new doctor.
   *
   */
  startAdd() {
    this.selected = null;
    this.mode = 'add';
    this.clearMessages();
    this.doctorForm.reset({ name: '', specialty: '', city: '', years_experience: 0,
                            gmc_number: '', accepting_patients: 'true' });
    this.scrollTo('doctor-form');
  }

  /**
   *
   * Opens the edit form filled in with the selected doctor's details.
   *
   */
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

  /**
   *
   * Ticks a working day, or unticks it if it was already ticked.
   *
   * @param day A day, e.g. "Mon".
   *
   */
  toggleDay(day: string) {
    this.selectedDays = this.selectedDays.includes(day)
      ? this.selectedDays.filter(d => d != day)
      : [...this.selectedDays, day];
  }

  /**
   *
   * ["Wed", "Mon"] -> ["Mon", "Wed"].
   *
   * @param days Working days in any order.
   *
   */
  sortDays(days: string[]) {
    return this.weekDays.filter(day => days.includes(day));
  }

  /**
   *
   * Checks whether a form field should show its error message (it is invalid and has been touched).
   *
   * @param control The form control to check.
   *
   */
  isInvalid(control: string) {
    return this.doctorForm.controls[control].invalid &&
           this.doctorForm.controls[control].touched;
  }

  // ===== saving =====

  /**
   *
   * Adds (POST) or updates (PUT) the doctor, then reloads the grid.
   *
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
   *
   * DELETE.
   *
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
    this.message = message;
    this.loadDoctors();            // refresh the grid from the database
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
    // show the API's own message, e.g. "Doctor has 3 upcoming appointments..."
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