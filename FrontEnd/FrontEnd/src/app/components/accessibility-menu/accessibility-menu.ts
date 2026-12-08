import { Component, ElementRef, HostListener } from '@angular/core';
import { RouterModule } from '@angular/router';
import { Accessibility, TextSize } from '../../services/accessibility';

/**
 *
 * The "Accessibility" button in the navbar and its panel of settings.
 *
 */
@Component({
  selector: 'app-accessibility-menu',
  imports: [RouterModule],
  templateUrl: './accessibility-menu.html',
  styleUrl: './accessibility-menu.css'
})
export class AccessibilityMenu {
  /**
   *
   * True when the settings panel is open.
   *
   */
  open: boolean = false;

  /**
   *
   * The three text size buttons: value, screen reader label and the letter shown.
   *
   */
  sizes: { value: TextSize, label: string, sample: string }[] = [
    { value: 'normal', label: 'Normal text size', sample: 'A' },
    { value: 'large',  label: 'Large text size',  sample: 'A+' },
    { value: 'larger', label: 'Largest text size', sample: 'A++' }
  ];

  /**
   *
   * Gets the Accessibility service and this element (to detect clicks outside the panel).
   *
   */
  constructor(protected a11y: Accessibility, private el: ElementRef) {}

  /**
   *
   * Opens the settings panel, or closes it if it is already open.
   *
   */
  toggle() {
    this.open = !this.open;
  }

  /**
   *
   * Click outside the menu -> close it.
   *
   * @param event The browser event.
   *
   */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    if (!this.el.nativeElement.contains(event.target)) {
      this.open = false;
    }
  }

  /**
   *
   * Escape closes it.
   *
   */
  @HostListener('document:keydown.escape')
  onEscape() {
    this.open = false;
  }
}
