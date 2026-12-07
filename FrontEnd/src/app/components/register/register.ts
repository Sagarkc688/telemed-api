import { Component } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { switchMap } from 'rxjs';
import { Auth } from '../../services/auth';

// our own validator for the WHOLE form: "Confirm password" must match "Password"
export function passwordsMatch(form: AbstractControl): ValidationErrors | null {
  const password = form.get('password')?.value;
  const confirm = form.get('confirm')?.value;
  return password && confirm && password != confirm ? { mismatch: true } : null;
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterModule],
  templateUrl: './register.html',
  styleUrl: '../login/login.css'          // same look as the Log in page
})
export class Register {
  registerForm = new FormGroup({
    name: new FormControl('', [Validators.required, Validators.maxLength(80)]),
    username: new FormControl('', [Validators.required, Validators.pattern(/^[a-z0-9_]{3,20}$/)]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(8)]),
    confirm: new FormControl('', Validators.required),
    terms: new FormControl(false, Validators.requiredTrue)
  }, { validators: passwordsMatch });

  errorMessage: string = '';
  loading: boolean = false;
  showPassword: boolean = false;

  constructor(private auth: Auth, private router: Router) {}

  isInvalid(field: string) {
    const control = this.registerForm.get(field);
    return !!control && control.invalid && control.touched;
  }

  // the confirm box shows an error when the two passwords differ
  confirmInvalid() {
    const confirm = this.registerForm.get('confirm')!;
    return confirm.touched && (confirm.invalid || this.registerForm.hasError('mismatch'));
  }

  onSubmit() {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    const values = this.registerForm.value;

    // 1. POST /register  2. then log straight in with the same details (switchMap)
    this.auth.register({
      name: values.name!.trim(),
      username: values.username!,
      email: values.email!.trim(),
      password: values.password!
    }).pipe(
      switchMap(() => this.auth.login(values.username!, values.password!))
    ).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/doctors']);          // ready to book a first appointment
      },
      error: (error) => {
        this.loading = false;
        // 400 / 409 messages come from the API (e.g. "That username is already taken")
        this.errorMessage = error.error?.error || "Sorry, we couldn't reach the server. Please try again.";
      }
    });
  }
}
