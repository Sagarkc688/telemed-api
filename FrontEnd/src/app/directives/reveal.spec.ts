import { ElementRef } from '@angular/core';
import { Reveal } from './reveal';

describe('Reveal', () => {
  it('should create an instance', () => {
    const directive = new Reveal(new ElementRef(document.createElement('div')));
    expect(directive).toBeTruthy();
  });

  it('should hide the element until it scrolls into view (unless motion is reduced)', () => {
    const element = document.createElement('div');
    const directive = new Reveal(new ElementRef(element));
    directive.ngOnInit();
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    expect(element.classList.contains('reveal')).toBe(!reduceMotion);
    directive.ngOnDestroy();
  });
});
