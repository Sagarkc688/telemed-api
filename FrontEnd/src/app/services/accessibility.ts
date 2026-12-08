import { Injectable, signal } from '@angular/core';

export type TextSize = 'normal' | 'large' | 'larger';

/**
 * The user's accessibility choices (text size, high contrast, reduce motion, underline links).
 * Each choice is a class on <html>, so ONE place in styles.css changes the whole site.
 * Choices are remembered in this browser (localStorage) for the next visit.
 */
@Injectable({ providedIn: 'root' })
export class Accessibility {
  textSize = signal<TextSize>('normal');
  highContrast = signal(false);
  reduceMotion = signal(false);
  underlineLinks = signal(false);

  private storageKey = 'tm-accessibility';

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

  setTextSize(size: TextSize) {
    this.textSize.set(size);
    this.saveAndApply();
  }

  toggleContrast() {
    this.highContrast.update(on => !on);
    this.saveAndApply();
  }

  toggleMotion() {
    this.reduceMotion.update(on => !on);
    this.saveAndApply();
  }

  toggleUnderline() {
    this.underlineLinks.update(on => !on);
    this.saveAndApply();
  }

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

  // put the matching classes on <html>
  private apply() {
    const html = document.documentElement.classList;
    html.toggle('a11y-text-large', this.textSize() == 'large');
    html.toggle('a11y-text-larger', this.textSize() == 'larger');
    html.toggle('a11y-contrast', this.highContrast());
    html.toggle('a11y-reduce-motion', this.reduceMotion());
    html.toggle('a11y-underline', this.underlineLinks());
  }
}
