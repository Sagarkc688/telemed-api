import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

/**
 *
 * One simple page for the footer's Legal links.
 * Each section has an id, so /info#privacy jumps straight to it.
 *
 */
@Component({
  selector: 'app-info',
  imports: [RouterModule],
  templateUrl: './info.html',
  styleUrl: './info.css'
})
export class Info {
  /**
   *
   * The four sections of the page, used for the side menu.
   *
   */
  sections = [
    { id: 'privacy', title: 'Privacy policy', icon: 'bi-shield-lock' },
    { id: 'terms', title: 'Terms of use', icon: 'bi-file-text' },
    { id: 'accessibility', title: 'Accessibility', icon: 'bi-universal-access' },
    { id: 'contact', title: 'Contact', icon: 'bi-envelope' }
  ];
}
