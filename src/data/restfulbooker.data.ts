/**
 * Restful Booker test data, straight from the test cases (API01-API10).
 */
import type { Booking, BookingPatch } from '../api/endpoints/restfulbooker/BookingApi';
import type { BookerCredentials } from '../api/endpoints/restfulbooker/AuthApi';
import { env } from '../config/env';

/** Valid credentials (API02). Come from env, defaulting to the public demo account. */
export const validCredentials: BookerCredentials = {
  username: env.bookerUsername,
  password: env.bookerPassword,
};

/** API03: right username, wrong password. */
export const invalidCredentials: BookerCredentials = {
  username: env.bookerUsername,
  password: 'wrongpassword',
};

/** API04: booking to create. */
export const newBooking: Booking = {
  firstname: 'Nam',
  lastname: 'Nguyen',
  totalprice: 250,
  depositpaid: true,
  bookingdates: { checkin: '2026-12-15', checkout: '2026-12-20' },
  additionalneeds: 'Breakfast',
};

/** API06 / API09: full replacement body. */
export const fullUpdate: Booking = {
  firstname: 'Nam',
  lastname: 'Nguyen',
  totalprice: 300,
  depositpaid: false,
  bookingdates: { checkin: '2026-12-16', checkout: '2026-12-22' },
  additionalneeds: 'Late checkout',
};

/** API07: partial update. */
export const partialUpdate: BookingPatch = { firstname: 'James', totalprice: 350 };

/** API10: an id that does not exist. */
export const NON_EXISTENT_BOOKING_ID = 999999;

/** API01: max acceptable response time for /ping. */
export const MAX_PING_MS = 3000;

export const responses = {
  created: 'Created',
  notFound: 'Not Found',
  forbidden: 'Forbidden',
  badCredentials: 'Bad credentials',
} as const;
