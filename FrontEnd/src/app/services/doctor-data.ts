import { Injectable } from '@angular/core';

/**
 *
 * Display helpers for doctors: CSS classes, photos and text.
 * All doctor DATA comes from the API (TelemedApi) - this service only decides how it LOOKS.
 *
 */
@Injectable({ providedIn: 'root' })
export class DoctorData {

  /**
   *
   * "Mental Health" -> "spec-mental-health" (the specialty chip style in styles.css).
   *
   * @param specialty A specialty name (empty for all).
   *
   */
  specialtyClass(specialty: string) {
    return 'spec-' + specialty.toLowerCase().replace(/ /g, '-');
  }

  /**
   *
   * ["Tue", "Wed", "Mon"] -> "Mon, Tue, Wed" (week order).
   *
   * @param days Working days in any order.
   *
   */
  sortDays(days: string[]) {
    const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return week.filter(day => days.includes(day)).join(', ');
  }

  /**
   *
   * Each doctor's photo: D101 -> "images/doctors/D101.jpg".
   *
   * @param doctorId The doctor id, e.g. D101.
   *
   */
  doctorImage(doctorId: string) {
    return 'images/doctors/' + doctorId + '.jpg';
  }

  /**
   *
   * If a photo is missing (e.g. a new doctor added by admin), show a plain placeholder instead.
   *
   * @param event The browser event.
   *
   */
  useFallbackImage(event: Event) {
    (event.target as HTMLImageElement).src = 'images/avatar-placeholder.svg';
  }

  /**
   *
   * A short "About" paragraph built from the doctor's real data.
   *
   * @param doctor A doctor from the API.
   *
   */
  doctorAbout(doctor: any) {
    const focus: any = {
      'General Practice': 'helps with everyday health problems, check-ups and long-term conditions',
      'Dermatology': 'treats skin, hair and nail problems such as eczema, acne and rashes',
      'Cardiology': 'looks after heart health, including blood pressure, chest pain and palpitations',
      'Paediatrics': 'cares for babies, children and teenagers',
      'Mental Health': 'supports people with anxiety, low mood, stress and sleep problems',
      'Respiratory': 'helps with breathing problems such as asthma, coughs and chest infections'
    };

    // ["Tue", "Mon"] -> "Mondays and Tuesdays" (in week order)
    const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const fullNames: any = { Mon: 'Mondays', Tue: 'Tuesdays', Wed: 'Wednesdays', Thu: 'Thursdays',
                             Fri: 'Fridays', Sat: 'Saturdays', Sun: 'Sundays' };
    const days = week.filter(day => doctor.available_days.includes(day))
                     .map(day => fullNames[day]);
    const dayText = days.length > 1
      ? days.slice(0, -1).join(', ') + ' and ' + days[days.length - 1]
      : days.join('');

    return doctor.name + ' ' + (focus[doctor.specialty] || 'sees patients online') +
           '. With ' + doctor.years_experience + " years' experience, they are based at " +
           doctor.clinic.name + ' and offer video and phone appointments on ' + dayText + '.';
  }
}
