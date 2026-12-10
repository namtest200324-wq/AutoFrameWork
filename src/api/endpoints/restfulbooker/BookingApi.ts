/**
 * Restful Booker: /booking and /ping.
 *
 * Auth: PUT, PATCH and DELETE need `Cookie: token=<token>`. The fixture
 * builds the ApiClient with cookieAuth(), so these calls are authenticated
 * automatically. Pass { auth: false } to send a request without the cookie.
 *
 * Quirks (checked against the live API):
 *   GET  /ping             201 "Created" (text)
 *   DELETE /booking/{id}   201 "Created" (text), not 200/204
 *   GET  deleted/unknown   404 "Not Found" (text)
 *   DELETE already deleted 405 "Method Not Allowed"
 *   PUT without auth       403 "Forbidden" (text)
 */
import { z } from 'zod';
import type { ApiClient, ApiResponse, RequestOptions } from '../../ApiClient';

// -----------------------------------------------------------------------------
// Schemas & types
// -----------------------------------------------------------------------------

/** ISO date "YYYY-MM-DD". */
const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected a YYYY-MM-DD date');

export const BookingDatesSchema = z.object({
  checkin: IsoDate,
  checkout: IsoDate,
});

export const BookingSchema = z.object({
  firstname: z.string(),
  lastname: z.string(),
  totalprice: z.number().int(),
  depositpaid: z.boolean(),
  bookingdates: BookingDatesSchema,
  additionalneeds: z.string().optional(),
});
export type Booking = z.infer<typeof BookingSchema>;

export const CreatedBookingSchema = z.object({
  bookingid: z.number().int().positive(),
  booking: BookingSchema,
});
export type CreatedBooking = z.infer<typeof CreatedBookingSchema>;

/** PATCH accepts any subset of fields. */
export type BookingPatch = Partial<Booking>;

// -----------------------------------------------------------------------------
// Endpoint class
// -----------------------------------------------------------------------------

export class BookingApi {
  static readonly basePath = '/booking';

  constructor(private readonly client: ApiClient) {}

  private itemPath(id: number): string {
    return `${BookingApi.basePath}/${String(id)}`;
  }

  /** GET /ping. Raw: the test asserts the 201 + "Created" quirk itself. */
  ping(): Promise<ApiResponse<unknown>> {
    return this.client.get('/ping', { auth: false });
  }

  /** POST /booking: 200 + { bookingid, booking } validated. */
  create(booking: Booking): Promise<ApiResponse<CreatedBooking>> {
    return this.client.post(BookingApi.basePath, booking, {
      auth: false,
      expectedStatus: 200,
      schema: CreatedBookingSchema,
    });
  }

  /** GET /booking/{id}: 200 + booking validated. */
  get(id: number): Promise<ApiResponse<Booking>> {
    return this.client.get(this.itemPath(id), {
      auth: false,
      expectedStatus: 200,
      schema: BookingSchema,
    });
  }

  /** PUT /booking/{id} (full update, needs auth): 200 + booking validated. */
  update(id: number, booking: Booking): Promise<ApiResponse<Booking>> {
    return this.client.put(this.itemPath(id), booking, {
      expectedStatus: 200,
      schema: BookingSchema,
    });
  }

  /** PATCH /booking/{id} (partial update, needs auth): 200 + booking validated. */
  partialUpdate(id: number, patch: BookingPatch): Promise<ApiResponse<Booking>> {
    return this.client.patch(this.itemPath(id), patch, {
      expectedStatus: 200,
      schema: BookingSchema,
    });
  }

  /** DELETE /booking/{id} (needs auth): 201 "Created". */
  delete(id: number): Promise<ApiResponse<unknown>> {
    return this.client.delete(this.itemPath(id), { expectedStatus: 201 });
  }

  /** Cleanup-safe delete: "already gone" (404/405) is not an error. */
  async deleteIfExists(id: number): Promise<void> {
    await this.client.delete(this.itemPath(id), { expectedStatus: [201, 404, 405] });
  }

  // --- Raw calls without assertions, for negative tests ----------------------

  getRaw(id: number): Promise<ApiResponse<unknown>> {
    return this.client.get(this.itemPath(id), { auth: false });
  }

  updateRaw(id: number, booking: Booking, options: RequestOptions = {}) {
    return this.client.put(this.itemPath(id), booking, options);
  }
}
