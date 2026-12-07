import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CountUp } from './count-up';

// a tiny test page that uses the directive
@Component({
  imports: [CountUp],
  template: `<span id="loading" [appCountUp]="'…'"></span><span id="number" [appCountUp]="24"></span>`
})
class TestPage {}

describe('CountUp', () => {
  it('should show text such as "…" as it is', () => {
    const fixture = TestBed.createComponent(TestPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#loading').textContent).toBe('…');
  });

  it('should show a number (0 while waiting, or the final value)', () => {
    const fixture = TestBed.createComponent(TestPage);
    fixture.detectChanges();
    const text = fixture.nativeElement.querySelector('#number').textContent;
    expect(['0', '24']).toContain(text);
  });
});
