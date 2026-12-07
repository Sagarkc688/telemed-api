import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  loginForm = new FormGroup({
    username: new FormControl('', Validators.required),
    password: new FormControl('', Validators.required)
  });

  errorMessage: string = '';
  loading: boolean = false;
  showPassword: boolean = false;
  sessionExpired: boolean = false;
  returnUrl: string = '/';

  constructor(private auth: Auth,
              private router: Router,
              private route: ActivatedRoute) {}

  ngOnInit() {
    const params = this.route.snapshot.queryParamMap;
    this.sessionExpired = params.get('expired') == 'true';

    // only accept pages INSIDE our app (must start with "/") - safer
    const returnUrl = params.get('returnUrl') || '/';
    // must be inside our app, and never the login page itself (that would loop)
    this.returnUrl = returnUrl.startsWith('/') && !returnUrl.startsWith('/login') ? returnUrl : '/';
    // "/" (the home page) is not a real page they were trying to reach -
    // after login we send them to their OWN page instead (see startPage)
  }

  // each role has its own "start page" after logging in
  startPage() {
    const role = this.auth.user()?.role;
    if (role == 'admin') {
      return '/admin';            // admin dashboard
    }
    if (role == 'doctor') {
      return '/';                 // doctors: their dashboard (shown on the home page)
    }
    return '/appointments';       // patients: their appointments
  }

  isInvalid(field: string) {
    const control = this.loginForm.get(field);
    return !!control && control.invalid && control.touched;
  }

  onSubmit() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    const username = this.loginForm.value.username!;
    const password = this.loginForm.value.password!;

    this.auth.login(username, password).subscribe({
      next: () => {
        this.loading = false;
        // were they trying to open a page (e.g. booking a doctor)? go back there
        // otherwise (they came from the home page) go to their own start page
        const goTo = this.returnUrl != '/' ? this.returnUrl : this.startPage();
        this.router.navigateByUrl(goTo);
      },
      error: (error) => {
        this.loading = false;
        if (error.status == 401) {
          this.errorMessage = 'Wrong username or password.';
        } else {
          this.errorMessage = "Sorry, we couldn't reach the server. Please try again.";
        }
      }
    });
  }
}