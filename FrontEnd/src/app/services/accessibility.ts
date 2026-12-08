import { Injectable, signal } from '@angular/core';

/** The three text sizes the user can choose in the Accessibility menu. */
export type TextSize = 'normal' | 'large' | 'larger';

/**
 * The user's accessibility choices (text size, high contrast, reduce motion, underline links).
 * Each choice is a class on <html>, so ONE place in styles.css changes the whole site.
 * Choices are remembered in this browser (localStorage) for the next visit.
 */
@Injectable({ providedIn: 'root' })
export class Accessibility {
  /** Text size. */
  textSize = signal<TextSize>('normal');
  /** High contrast. */
  highContrast = signal(false);
  /** Reduce motion. */
  reduceMotion = signal(false);
  /** Underline links. */
  underlineLinks = signal(false);

  /** Storage key. */
  private storageKey = 'tm-accessibility';

  /** Angular injects the services this class uses. */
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

  /** Set text size. */
  setTextSize(size: TextSize) {
    this.textSize.set(size);
    this.saveAndApply();
  }

  /** Toggle contrast. */
  toggleContrast() {
    this.highContrast.update(on => !on);
    this.saveAndApply();
  }

  /** Toggle motion. */
  toggleMotion() {
    this.reduceMotion.update(on => !on);
    this.saveAndApply();
  }

  /** Toggle underline. */
  toggleUnderline() {
    this.underlineLinks.update(on => !on);
    this.saveAndApply();
  }

  /** Reset. */
  reset() {
    this.textSize.set('normal');
    this.highContrast.set(false);
    this.reduceMotion.set(false);
    this.underlineLinks.set(false);
    this.saveAndApply();
  }

  /** true if animations should be skipped (the user's choice OR their device setting) */
  motionIsReduced() {
    return this.reduceMotion() || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /** Save and apply. */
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
   * put the matching classes on <html>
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
