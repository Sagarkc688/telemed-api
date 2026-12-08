import { Component, ElementRef, HostListener } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { Auth } from '../../services/auth';
import { AccessibilityMenu } from '../accessibility-menu/accessibility-menu';

/**
 * Navbar: role-based links, user menu, accessibility menu and log in / sign up.
 */
@Component({
  selector: 'app-navigation',
  imports: [RouterModule, AccessibilityMenu],
  templateUrl: './navigation.html',
  styleUrl: './navigation.css'
})
export class Navigation {
  /** Menu open. */
  menuOpen: boolean = false;        // the phone menu (☰)
  /** User menu open. */
  userMenuOpen: boolean = false;    // the name / avatar dropdown
  /** Scrolled. */
  scrolled: boolean = false;        // true after scrolling 10px -> soft shadow under the navbar

  /** Angular injects the services this class uses. */
  constructor(protected auth: Auth, protected router: Router, private el: ElementRef) {}

  /** Toggle menu. */
  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  /** Toggle user menu. */
  toggleUserMenu() {
    this.userMenuOpen = !this.userMenuOpen;
  }

  /** Close menu. */
  closeMenu() {
    this.menuOpen = false;
    this.userMenuOpen = false;
  }

  /**
   * click anywhere OUTSIDE the navbar -> close the dropdown
   */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    if (!this.el.nativeElement.contains(event.target)) {
      this.userMenuOpen = false;
    }
  }

  /**
   * the page was scrolled: add the shadow once we are more than 10px down
   */
  @HostListener('window:scroll')
  onScroll() {
    this.scrolled = window.scrollY > 10;
  }

  /**
   * Escape key closes the dropdown (keyboard users)
   */
  @HostListener('document:keydown.escape')
  onEscape() {
    this.userMenuOpen = false;
  }

  /**
   * the name shown in the navbar, made from the username in the token
   * "drwilson" (doctor) -> "Dr Wilson",  "sarah" -> "Sarah",  "admin" -> "Admin"
   */
  displayName() {
    const user = this.auth.user();
    if (!user) {
      return '';
    }
    let name: string = user.user;
    if (user.role == 'doctor' && name.toLowerCase().startsWith('dr')) {
      name = name.substring(2);
      return 'Dr ' + name.charAt(0).toUpperCase() + name.slice(1);
    }
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  /**
   * "Dr Wilson" -> "DW",  "Sarah" -> "S"
   */
  initials() {
    return this.displayName()
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .substring(0, 2)
      .toUpperCase();
  }


  /** Logout. */
  logout() {
    this.closeMenu();
    // go home whether the API call works or not (the token is forgotten either way)
    this.auth.logout().subscribe({
      complete: () => this.router.navigate(['/']),
      error: () => this.router.navigate(['/'])
    });
  }
}
