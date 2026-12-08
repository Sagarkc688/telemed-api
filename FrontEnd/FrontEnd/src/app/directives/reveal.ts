import { Directive, ElementRef, Input, OnDestroy, OnInit } from '@angular/core';

/**
 *
 * Add appReveal to any element: it fades + slides up when scrolled into view
 * [revealDelay]="200" waits 200ms first (to make cards appear one after another).
 *
 */
@Directive({
  selector: '[appReveal]'
})
export class Reveal implements OnInit, OnDestroy {
  /**
   *
   * Wait this many milliseconds before fading in (to show cards one after another).
   *
   */
  @Input() revealDelay: number = 0;

  /**
   *
   * Watches when the element scrolls into view.
   *
   */
  private observer?: IntersectionObserver;

  /**
   *
   * Gets the element to reveal.
   *
   */
  constructor(private el: ElementRef<HTMLElement>) {}

  /**
   *
   * Hides the element and fades it in once 15% of it is on screen.
   *
   */
  ngOnInit() {
    const element = this.el.nativeElement;

    // no animation for people who turned animations off (or very old browsers)
    // the device setting OR the site's own "Stop animations" switch
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
                         document.documentElement.classList.contains('a11y-reduce-motion');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      return;
    }

    element.classList.add('reveal');                 // hidden at first
    element.style.animationDelay = this.revealDelay + 'ms';

    // the browser tells us when at least 15% of the element is on screen
    this.observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        element.classList.add('revealed');           // plays the animation
        this.observer?.disconnect();                 // only once
      }
    }, { threshold: 0.15 });

    this.observer.observe(element);
  }

  /**
   *
   * Stop watching if the page is left before it was revealed.
   *
   */
  ngOnDestroy() {
    this.observer?.disconnect();
  }
}