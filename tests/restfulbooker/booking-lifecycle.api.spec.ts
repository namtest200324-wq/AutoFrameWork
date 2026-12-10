/**
 * Restful Booker booking lifecycle: API02, API04-API08, chained as the test
 * cases describe:
 *
 *   API02 token ─────────────────────────┐
 *   API04 create -> bookingid -> API05 get, API06 PUT, API07 PATCH, API08 DELETE
 *
 * Serial mode: the tests run in order in one worker and share `token` and
 * `bookingId`. If one fails, the rest are skipped (they depend on it), and
 * on retry the whole chain runs again from API02.
 *
 * afterAll deletes the booking if the chain stopped before API08.
 */
import type { APIRequestContext } from '@playwright/test';
import {
  test,
  expect,
  createBooker,
  newBookerRequest,
} from '../../src/fixtures/restfulbooker.fixture';
import type { Booker } from '../../src/fixtures/restfulbooker.fixture';
import { TokenResponseSchema } from '../../src/api/endpoints/restfulbooker/AuthApi';
import {
  fullUpdate,
  newBooking,
  partialUpdate,
  responses,
  validCredentials,
} from '../../src/data/restfulbooker.data';

test.describe('Restful Booker - Booking lifecycle', { tag: '@api' }, () => {
  test.describe.configure({ mode: 'serial' });

  let request: APIRequestContext;
  /** Client without a token: login, create and read need no auth. */
  let anonymous: Booker;
  let token = '';
  let bookingId = 0;
  let deleted = false;

  /** Client that sends Cookie: token=<API02 token>. */
  const authenticated = (): Booker => {
    expect(token, 'API02 must run first and save a token').not.toBe('');
    return createBooker(request, token);
  };

  const savedBookingId = (): number => {
    expect(bookingId, 'API04 must run first and save a booking id').toBeGreaterThan(0);
    return bookingId;
  };

  test.beforeAll(async ({ playwright }) => {
    request = await newBookerRequest(playwright.request);
    anonymous = createBooker(request);
  });

  test.afterAll(async () => {
    // Shared public API: never leave our booking behind.
    if (bookingId > 0 && !deleted && token !== '') {
      await createBooker(request, token).bookings.deleteIfExists(bookingId);
    }
    await request.dispose();
  });

  test(
    'API02 - Create auth token with valid credentials',
    { tag: ['@smoke', '@regression'] },
    async () => {
      const response = await anonymous.auth.createToken(validCredentials);

      expect(response.status).toBe(200);
      const { token: received } = TokenResponseSchema.parse(response.body);
      expect(received.length).toBeGreaterThan(10);

      token = received;
    },
  );

  test('API04 - Create a new booking', { tag: ['@smoke', '@regression'] }, async () => {
    const response = await anonymous.bookings.create(newBooking);

    expect(response.status).toBe(200);
    expect(Number.isInteger(response.body.bookingid)).toBe(true);
    expect(response.body.bookingid).toBeGreaterThan(0);
    // Every field: names, price, deposit, dates and additional needs.
    expect(response.body.booking).toEqual(newBooking);

    bookingId = response.body.bookingid;
  });

  test('API05 - Get booking by id', { tag: '@regression' }, async () => {
    const response = await anonymous.bookings.get(savedBookingId());

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toMatchObject({
      firstname: newBooking.firstname,
      lastname: newBooking.lastname,
      totalprice: newBooking.totalprice,
    });
    expect(response.body.bookingdates).toEqual(newBooking.bookingdates);
  });

  test('API06 - Update booking with PUT (full update)', { tag: '@regression' }, async () => {
    const response = await authenticated().bookings.update(savedBookingId(), fullUpdate);

    expect(response.status).toBe(200);
    // firstname, totalprice 300, depositpaid false, new dates, "Late checkout".
    expect(response.body).toEqual(fullUpdate);
  });

  test('API07 - Partial update booking with PATCH', { tag: '@regression' }, async () => {
    const response = await authenticated().bookings.partialUpdate(savedBookingId(), partialUpdate);

    expect(response.status).toBe(200);
    // Changed: firstname "James", totalprice 350. Everything else from API06 preserved.
    expect(response.body).toEqual({ ...fullUpdate, ...partialUpdate });
  });

  test('API08 - Delete booking and verify deletion', { tag: '@regression' }, async () => {
    const id = savedBookingId();

    await test.step('DELETE returns 201 "Created"', async () => {
      const response = await authenticated().bookings.delete(id);
      expect(response.status).toBe(201);
      expect(response.body).toBe(responses.created);
      deleted = true;
    });

    await test.step('GET after delete returns 404 "Not Found"', async () => {
      const response = await anonymous.bookings.getRaw(id);
      expect(response.status).toBe(404);
      expect(String(response.body)).toContain(responses.notFound);
    });
  });
});
