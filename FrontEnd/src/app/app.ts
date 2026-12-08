import { Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Navigation } from './components/navigation/navigation';

/** Page titles for the browser tab (and for screen readers, which read the title out) */
const PAGE_TITLES: { [path: string]: string } = {
  '/': 'Home',
  '/doctors': 'Find a doctor',
  '/login': 'Log in',
  '/register': 'Sign up',
  '/appointments': 'Appointments',
  '/my-availability': 'My working days',
  '/admin': 'Admin dashboard',
  '/admin/doctors': 'Manage doctors',
  '/info': 'About this service',
  '/test': 'Web service tests'
};

/**
 * Root component: navbar, the page shown by the router, and the footer. Also sets each page title and moves focus to the new page heading.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, Navigation],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  /** Year. */
  protected year = new Date().getFullYear();

  /** Router. */
  private router = inject(Router);
  /** Title service. */
  private titleService = inject(Title);
  /** Last path. */
  private lastPath = '';

  /** Angular injects the services this class uses. */
  constructor() {
    // every time a NEW PAGE opens (not just a filter in the URL changing)...
    this.router.events.pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        const url = new URL(event.urlAfterRedirects, window.location.origin);
        const path = url.pathname;
        if (path == this.lastPath) {
          return;                      // same page, only ?filters changed - leave focus alone
        }
        const firstPage = this.lastPath == '';
        this.lastPath = path;

        // 1. a clear tab title, e.g. "Find a doctor – Telemedicine"
        this.titleService.setTitle(this.pageTitle(path) + ' – Telemedicine');

        // 2. move keyboard + screen reader focus to the new page's main heading
        //    (a single-page app doesn't reload, so without this focus stays on the old link)
        if (!firstPage && !url.hash) {
          setTimeout(() => this.focusHeading(), 100);
        }
      });
  }

  /** Page title. */
  pageTitle(path: string) {
    if (path.endsWith('/book')) return 'Book an appointment';
    if (path.startsWith('/doctors/')) return 'Doctor profile';
    return PAGE_TITLES[path] || 'Telemedicine';
  }

  /** Focus heading. */
  private focusHeading() {
    const heading = document.querySelector('main h1') as HTMLElement | null;
    if (heading) {
      heading.setAttribute('tabindex', '-1');       // -1 = can be focused by code, not by Tab
      heading.focus({ preventScroll: true });
    }
  }
}
