import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

/**
 *
 * Providers that most tests need:
 * - a FAKE HttpClient (no real API calls - HttpTestingController answers instead)
 * - an empty router (for routerLink, ActivatedRoute and Router).
 *
 */
export const testProviders = [
  provideHttpClient(),
  provideHttpClientTesting(),
  provideRouter([])
];

/**
 *
 * Builds a fake JWT whose middle part (the payload) holds these values.
 * The front end only DECODES the payload, so the signature can be anything.
 *
 * @param payload The values to put in the token.
 *
 */
export function fakeToken(payload: any) {
  const encode = (value: any) => btoa(JSON.stringify(value));
  return encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode(payload) + '.signature';
}
