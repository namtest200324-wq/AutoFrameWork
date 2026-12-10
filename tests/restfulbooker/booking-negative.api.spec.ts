/**
 * Restful Booker negative cases: API09 (update without auth), API10 (unknown id).
 */
import { test, expect } from '../../src/fixtures/restfulbooker.fixture';
import { BookingSchema } from '../../src/api/endpoints/restfulbooker/BookingApi';
import {
  fullUpdate,
  newBooking,
  NON_EXISTENT_BOOKING_ID,
  responses,
} from '../../src/data/restfulbooker.data';

test.describe('Restful Booker - Negative', { tag: '@api' }, () => {
  test(
    'API09 - Update booking without auth returns 403',
    { tag: '@regression' },
    async ({ booker, cleanup }) => {
      const { bookings } = booker;

      const { body: created } = await bookings.create(newBooking);
      const id = created.bookingid;
      cleanup.add(`booking ${String(id)}`, () => bookings.deleteIfExists(id));

      await test.step('PUT with no cookie and no Authorization header', async () => {
        // auth: false -> the client sends neither Cookie nor Authorization.
        const response = await bookings.updateRaw(id, fullUpdate, { auth: false });
        expect(response.status).toBe(403);
        expect(response.body).toBe(responses.forbidden);
      });

      await test.step('booking was not changed', async () => {
        const { body: current } = await bookings.get(id);
        expect(current.firstname).toBe(newBooking.firstname);
        expect(current.totalprice).toBe(newBooking.totalprice);
        expect(current).toEqual(newBooking);
      });
    },
  );

  test(
    'API10 - Get non-existent booking returns 404',
    { tag: '@regression' },
    async ({ publicBooker }) => {
      const response = await publicBooker.bookings.getRaw(NON_EXISTENT_BOOKING_ID);

      expect(response.status).toBe(404);
      expect(String(response.body)).toContain(responses.notFound);
      // Not a booking: no firstname/lastname, fails the booking schema.
      expect(response.body).not.toHaveProperty('firstname');
      expect(response.body).not.toHaveProperty('lastname');
      expect(BookingSchema.safeParse(response.body).success).toBe(false);
    },
  );
});
