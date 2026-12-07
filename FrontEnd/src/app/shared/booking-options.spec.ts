import { FormControl } from '@angular/forms';
import { TIME_SLOTS, toIsoDate, nextWorkingDates, futureDate } from './booking-options';

describe('booking-options', () => {
  it('should offer 16 half-hour slots from 09:00 to 16:30', () => {
    expect(TIME_SLOTS.length).toBe(16);
    expect(TIME_SLOTS[0]).toBe('09:00');
    expect(TIME_SLOTS[15]).toBe('16:30');
  });

  it('toIsoDate should give YYYY-MM-DD', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');   // months start at 0
  });

  it('nextWorkingDates should only return days the doctor works', () => {
    const dates = nextWorkingDates(['Mon', 'Wed'], 6);
    expect(dates.length).toBe(6);
    // getDay(): 1 = Monday, 3 = Wednesday
    expect(dates.every(d => d.getDay() == 1 || d.getDay() == 3)).toBeTrue();
  });

  it('futureDate validator should refuse today and accept tomorrow', () => {
    const today = toIsoDate(new Date());
    const tomorrow = toIsoDate(new Date(Date.now() + 24 * 60 * 60 * 1000));
    expect(futureDate(new FormControl(today))).toEqual({ notFuture: true });
    expect(futureDate(new FormControl(tomorrow))).toBeNull();
    expect(futureDate(new FormControl(''))).toBeNull();     // empty is left to Validators.required
  });
});
