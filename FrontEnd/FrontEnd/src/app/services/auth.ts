import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { tap, finalize } from 'rxjs';

/**
 *
 * Login, sign up and logout; keeps the JWT and the logged-in user (a signal).
 *
 */
@Injectable({ providedIn: 'root' })
export class Auth {
  /**
   *
   * The address of the Flask API.
   *
   */
  private apiUrl = 'http://localhost:5001/api/v1.0';

  /**
   *
   * The logged-in user (null when logged out)
   * a SIGNAL - anything showing it (like the navbar) updates instantly when it changes.
   *
   */
  user = signal<any>(this.readUserFromToken());

  /**
   *
   * Gets HttpClient to call the API.
   *
   */
  constructor(private http: HttpClient) {}

  /**
   *
   * GET /login using Basic Auth -> the API sends back { token }.
   *
   * @param username The username.
   * @param password The password.
   * @returns An Observable of the API response.
   *
   */
  login(username: string, password: string) {
    const headers = new HttpHeaders({
      Authorization: 'Basic ' + btoa(username + ':' + password)
    });

    return this.http.get<any>(this.apiUrl + '/login', { headers }).pipe(
      // tap = "do something extra with the answer, without changing it"
      tap(response => {
        sessionStorage.setItem('token', response.token);
        this.user.set(this.readUserFromToken());
      })
    );
  }

  /**
   *
   * POST /register - creates a PATIENT account (the API reads request.form, so we send FormData).
   *
   * @param details Name, username, email and password.
   * @returns An Observable of the API response.
   *
   */
  register(details: { name: string, username: string, email: string, password: string }) {
    const formData = new FormData();
    formData.append('name', details.name);
    formData.append('username', details.username);
    formData.append('email', details.email);
    formData.append('password', details.password);
    return this.http.post<any>(this.apiUrl + '/register', formData);
  }

  /**
   *
   * GET /logout - the API puts the token on its blacklist
   * (the interceptor adds the token header for us).
   *
   * @returns An Observable of the API response.
   *
   */
  logout() {
    return this.http.get(this.apiUrl + '/logout').pipe(
      // finalize = runs at the end whether it worked or failed,
      // so we ALWAYS forget the token on this side
      finalize(() => this.clearToken())
    );
  }

  /**
   *
   * The JWT saved in this browser tab, or null when logged out.
   *
   */
  getToken() {
    return sessionStorage.getItem('token');
  }

  /**
   *
   * True if a user is logged in.
   *
   */
  isLoggedIn() {
    return this.user() !== null;
  }

  /**
   *
   * Forget the token on this side.
   *
   */
  clearToken() {
    sessionStorage.removeItem('token');
    this.user.set(null);
  }

  /**
   *
   * A JWT has 3 parts: header.PAYLOAD.signature
   * the payload holds the user details - we read it to show the name and role.
   *
   */
  private readUserFromToken() {
    const token = sessionStorage.getItem('token');
    if (!token) {
      return null;
    }
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));

      // expired? (exp is in seconds, Date.now() is in milliseconds)
      if (payload.exp * 1000 < Date.now()) {
        sessionStorage.removeItem('token');
        return null;
      }
      return payload;
    } catch {
      sessionStorage.removeItem('token');   // broken token - throw it away
      return null;
    }
  }
}