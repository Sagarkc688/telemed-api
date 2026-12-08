import { Injectable, signal } from '@angular/core';

/**
 *
 * The three text sizes the user can choose in the Accessibility menu.
 *
 */
export type TextSize = 'normal' | 'large' | 'larger';

/**
 *
 * The user's accessibility choices (text size, high contrast, reduce motion, underline links).
 * Each choice is a class on <html>, so ONE place in styles.css changes the whole site.
 * Choices are remembered in this browser (localStorage) for the next visit.
 *
 */
@Injectable({ providedIn: 'root' })
export class Accessibility {
  /**
   *
   * The chosen text size.
   *
   */
  textSize = signal<TextSize>('normal');

  /**
   *
   * True when high contrast is on.
   *
   */
  highContrast = signal(false);

  /**
   *
   * True when "Stop animations" is on.
   *
   */
  reduceMotion = signal(false);

  /**
   *
   * True when every link is underlined.
   *
   */
  underlineLinks = signal(false);

  /**
   *
   * The localStorage key the choices are saved under.
   *
   */
  private storageKey = 'tm-accessibility';

  /**
   *
   * Loads saved choices from localStorage and applies them.
   *
   */
  constructor() {
    // load saved choices (storage can be blocked, so try/catch)
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey) || '{}');
      this.textSize.set(saved.textSize || 'normal');
      this.highContrast.set(!!saved.highContrast);
      this.reduceMotion.set(!!saved.reduceMotion);
      this.underlineLinks.set(!!saved.underlineLinks);
    } catch {
      // nothing saved - keep the defaults
    }
    this.apply();
  }

  /**
   *
   * Changes the text size.
   *
   * @param size The text size chosen.
   *
   */
  setTextSize(size: TextSize) {
    this.textSize.set(size);
    this.saveAndApply();
  }

  /**
   *
   * Turns high contrast on or off.
   *
   */
  toggleContrast() {
    this.highContrast.update(on => !on);
    this.saveAndApply();
  }

  /**
   *
   * Turns "Stop animations" on or off.
   *
   */
  toggleMotion() {
    this.reduceMotion.update(on => !on);
    this.saveAndApply();
  }

  /**
   *
   * Turns "Underline links" on or off.
   *
   */
  toggleUnderline() {
    this.underlineLinks.update(on => !on);
    this.saveAndApply();
  }

  /**
   *
   * Puts every setting back to normal.
   *
   */
  reset() {
    this.textSize.set('normal');
    this.highContrast.set(false);
    this.reduceMotion.set(false);
    this.underlineLinks.set(false);
    this.saveAndApply();
  }

  /**
   *
   * Saves the choices to localStorage and applies them.
   *
   */
  private saveAndApply() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({
        textSize: this.textSize(), highContrast: this.highContrast(),
        reduceMotion: this.reduceMotion(), underlineLinks: this.underlineLinks()
      }));
    } catch {
      // can't save (private mode) - the choice still works until the page is closed
    }
    this.apply();
  }

  /**
   *
   * Put the matching classes on <html>.
   *
   */
  private apply() {
    const html = document.documentElement.classList;
    html.toggle('a11y-text-large', this.textSize() == 'large');
    html.toggle('a11y-text-larger', this.textSize() == 'larger');
    html.toggle('a11y-contrast', this.highContrast());
    html.toggle('a11y-reduce-motion', this.reduceMotion());
    html.toggle('a11y-underline', this.underlineLinks());
  }
}
