import { TestBed } from '@angular/core/testing';
import { Accessibility } from './accessibility';

describe('Accessibility', () => {
  let service: Accessibility;
  const html = document.documentElement.classList;

  beforeEach(() => {
    localStorage.removeItem('tm-accessibility');
    TestBed.configureTestingModule({});
    service = TestBed.inject(Accessibility);
  });

  afterEach(() => {
    service.reset();
    localStorage.removeItem('tm-accessibility');
  });

  it('should start with the normal settings', () => {
    expect(service.textSize()).toBe('normal');
    expect(service.highContrast()).toBeFalse();
  });

  it('should put a class on <html> for larger text', () => {
    service.setTextSize('larger');
    expect(html.contains('a11y-text-larger')).toBeTrue();
    expect(html.contains('a11y-text-large')).toBeFalse();
  });

  it('should switch high contrast on and off', () => {
    service.toggleContrast();
    expect(html.contains('a11y-contrast')).toBeTrue();
    service.toggleContrast();
    expect(html.contains('a11y-contrast')).toBeFalse();
  });

  it('should remember the choices in localStorage', () => {
    service.toggleUnderline();
    const saved = JSON.parse(localStorage.getItem('tm-accessibility')!);
    expect(saved.underlineLinks).toBeTrue();
  });

  it('reduce motion should count as reduced motion', () => {
    service.toggleMotion();
    expect(service.motionIsReduced()).toBeTrue();
  });
});
