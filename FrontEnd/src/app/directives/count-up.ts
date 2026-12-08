import { Directive, ElementRef, Input, OnChanges, OnDestroy, OnInit } from '@angular/core';

/**
 * <span [appCountUp]="24"></span>
 * Shows the number, counting up from 0 the FIRST time it scrolls into view (about 1 second).
 * Text like "…" (still loading) is shown as it is. No counting if the user turned animations off.
 */
@Directive({
  selector: '[appCountUp]'
})
export class CountUp implements OnInit, OnChanges, OnDestroy {
  /** The number to count up to (text such as "…" is shown as it is). */
  @Input('appCountUp') value: number | string | null = null;
  /** How long the counting takes, in milliseconds. */
  @Input() countDuration: number = 1000;

  /** Seen. */
  private seen = false;                      // has it been on screen yet?
  /** Observer. */
  private observer?: IntersectionObserver;
  /** Frame. */
  private frame = 0;

  /** Angular injects the services this class uses. */
  constructor(private el: ElementRef<HTMLElement>) {}

  /** Angular lifecycle hook (ngOnInit). */
  ngOnInit() {
    if (!('IntersectionObserver' in window)) {
      this.seen = true;
      this.show();
      return;
    }
    this.observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        this.seen = true;
        this.show();
        this.observer?.disconnect();         // only once
      }
    }, { threshold: 0.15 });
    this.observer.observe(this.el.nativeElement);
  }

  /**
   * the value changed (e.g. the API answered) - show the new value
   */
  ngOnChanges() {
    this.show();
  }

  /** Angular lifecycle hook (ngOnDestroy). */
  ngOnDestroy() {
    this.observer?.disconnect();
    cancelAnimationFrame(this.frame);
  }

  /** Show. */
  private show() {
    const element = this.el.nativeElement;
    const target = Number(this.value);
    cancelAnimationFrame(this.frame);

    // not a number (e.g. "…") - just show it
    if (this.value === null || this.value === '' || isNaN(target)) {
      element.textContent = this.value === null ? '' : String(this.value);
      return;
    }

    // the device setting OR the site's own "Stop animations" switch
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
                         document.documentElement.classList.contains('a11y-reduce-motion');
    if (reduceMotion) {
      element.textContent = String(target);
      return;
    }
    if (!this.seen) {
      element.textContent = '0';             // waits at 0 until it is on screen
      return;
    }

    // count from 0 to the target, fast at first then slowing down (ease-out)
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min((now - start) / this.countDuration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = String(Math.round(target * eased));
      if (progress < 1) {
        this.frame = requestAnimationFrame(step);
      }
    };
    this.frame = requestAnimationFrame(step);
  }
}
