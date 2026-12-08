import { Routes } from '@angular/router';
import { Home } from './components/home/home';
import { Doctors } from './components/doctors/doctors';
import { Doctor } from './components/doctor/doctor';
import { Login } from './components/login/login';
import { Appointments } from './components/appointments/appointments';
import { BookAppointment } from './components/book-appointment/book-appointment';
import { AdminDashboard } from './components/admin-dashboard/admin-dashboard';
import { ManageDoctors } from './components/manage-doctors/manage-doctors';
import { MyAvailability } from './components/my-availability/my-availability';
import { Info } from './components/info/info';
import { Register } from './components/register/register';
import { TestWebService } from './components/test-web-service/test-web-service';
import { authGuard } from './guards/auth-guard';
import { adminGuard } from './guards/admin-guard';
import { doctorGuard } from './guards/doctor-guard';

/**
 *
 * Every page of the app, its URL and the guard that protects it.
 * Unknown URLs go back to the home page.
 *
 */
export const routes: Routes = [
  { path: '', component: Home },
  { path: 'doctors', component: Doctors },
  { path: 'doctors/:id', component: Doctor },
  { path: 'doctors/:id/book', component: BookAppointment, canActivate: [authGuard] },
  { path: 'login', component: Login },
  { path: 'info', component: Info },
  { path: 'register', component: Register },
  { path: 'appointments', component: Appointments, canActivate: [authGuard] },
  { path: 'my-availability', component: MyAvailability, canActivate: [doctorGuard] },
  { path: 'admin', component: AdminDashboard, canActivate: [adminGuard] },
  { path: 'admin/doctors', component: ManageDoctors, canActivate: [adminGuard] },
  { path: 'test', component: TestWebService },
  { path: '**', redirectTo: '' }   // any unknown URL -> home page (must stay LAST)
];