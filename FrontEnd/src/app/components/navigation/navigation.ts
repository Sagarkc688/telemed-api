import { Component, ElementRef, HostListener } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { Auth } from '../../services/auth';
import { AccessibilityMenu } from '../accessibility-menu/accessibility-menu';

/**
 *
 * Navbar: role-based links, user menu, accessibility menu and log in / sign up.
 *
 */
@Component({
  selector: 'app-navigation',
  imports: [RouterModule, AccessibilityMenu],
  templateUrl: './navigation.html',
  styleUrl: './navigation.css'
})
export class Navigation {
  /**
   *
   * True when the phone menu (☰) is open.
   *
   */
  menuOpen: boolean = false;

  /**
   *
   * True when the user dropdown is open.
   *
   */
  userMenuOpen: boolean = false;

  /**
   *
   * True after scrolling 10px, to add a soft shadow under the navbar.
   *
   */
  scrolled: boolean = false;

  /**
   *
   * Gets the Auth service, the router and this element (to detect clicks outside).
   *
   */
  constructor(protected auth: Auth, protected router: Router, private el: ElementRef) {}

  /**
   *
   * Opens or closes the phone menu.
   *
   */
  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  /**
   *
   * Opens or closes the user dropdown.
   *
   */
  toggleUserMenu() {
    this.userMenuOpen = !this.userMenuOpen;
  }

  /**
   *
   * Closes both menus (after a link is clicked).
   *
   */
  closeMenu() {
    this.menuOpen = false;
    this.userMenuOpen = false;
  }

  /**
   *
   * Click anywhere OUTSIDE the navbar -> close the dropdown.
   *
   * @param event The browser event.
   *
   */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    if (!this.el.nativeElement.contains(event.target)) {
      this.userMenuOpen = false;
    }
  }

  /**
   *
   * The page was scrolled: add the shadow once we are more than 10px down.
   *
   */
  @HostListener('window:scroll')
  onScroll() {
    this.scrolled = window.scrollY > 10;
  }

  /**
   *
   * Escape key closes the dropdown (keyboard users).
   *
   */
  @HostListener('document:keydown.escape')
  onEscape() {
    this.userMenuOpen = false;
  }

  /**
   *
   * The name shown in the navbar, made from the username in the token
   * "drwilson" (doctor) -> "Dr Wilson",  "sarah" -> "Sarah",  "admin" -> "Admin".
   *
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
   *
   * "Dr Wilson" -> "DW",  "Sarah" -> "S".
   *
   */
  initials() {
    return this.displayName()
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .substring(0, 2)
      .toUpperCase();
  }

  /**
   *
   * Logs out and goes to the home page (even if the API call fails).
   *
   */
  logout() {
    this.closeMenu();
    // go home whether the API call works or not (the token is forgotten either way)
    this.auth.logout().subscribe({
      complete: () => this.router.navigate(['/']),
      error: () => this.router.navigate(['/'])
    });
  }
}
