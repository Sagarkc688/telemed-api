import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Auth } from '../../services/auth';

/**
 *
 * Log in page: Basic Auth login that stores the JWT and sends each role to its own start page.
 *
 */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  /**
   *
   * The login form: username and password (both required).
   *
   */
  loginForm = new FormGroup({
    username: new FormControl('', Validators.required),
    password: new FormControl('', Validators.required)
  });

  /**
   *
   * Error message shown when the API call fails (empty means no error).
   *
   */
  errorMessage: string = '';

  /**
   *
   * True while the data is loading from the API, so a spinner can be shown.
   *
   */
  loading: boolean = false;

  /**
   *
   * True when the password is shown as plain text (the eye button).
   *
   */
  showPassword: boolean = false;

  /**
   *
   * True when the user was sent here because their token expired.
   *
   */
  sessionExpired: boolean = false;

  /**
   *
   * The page to open after login (only for pages that needed a login).
   *
   */
  returnUrl: string = '/';

  /**
   *
   * Gets the Auth service, the router and the current URL.
   *
   */
  constructor(private auth: Auth,
              private router: Router,
              private route: ActivatedRoute) {}

  /**
   *
   * Reads returnUrl and "expired" from the URL (only pages inside the app are allowed).
   *
   */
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

  /**
   *
   * Each role has its own "start page" after logging in.
   *
   */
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

  /**
   *
   * Checks whether a form field should show its error message (it is invalid and has been touched).
   *
   * @param field The name of the form field.
   *
   */
  isInvalid(field: string) {
    const control = this.loginForm.get(field);
    return !!control && control.invalid && control.touched;
  }

  /**
   *
   * Logs in, then opens the page the user wanted or their role's start page.
   *
   */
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