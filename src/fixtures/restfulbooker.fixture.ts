/**
 * Fixtures for the Restful Booker API suite (tests/restfulbooker).
 *
 *   import { test, expect } from '../../src/fixtures/restfulbooker.fixture';
 *
 *   bookerToken   Worker scope: POST /auth once per worker; reused by every
 *                 test (sent as Cookie: token=<token>).
 *   booker        Test scope: { auth, bookings } on a client that already
 *                 carries the token cookie. Use { auth: false } per call
 *                 to send a request without it.
 *   publicBooker  Test scope: same helpers WITHOUT a token, for tests that
 *                 must not depend on a successful login (ping, bad login, 404).
 *   cleanup       Register deletes; runs after the test while `booker` is
 *                 still open (overrides the base cleanup to guarantee that).
 *
 * Restful Booker is a shared public API: everything a test creates must be
 * deleted afterwards (cleanup.add right after create).
 */
import type { APIRequest, APIRequestContext } from '@playwright/test';
import { test as base, expect } from './base.fixture';
import { ApiClient, cookieAuth } from '../api/ApiClient';
import { AuthApi } from '../api/endpoints/restfulbooker/AuthApi';
import { BookingApi } from '../api/endpoints/restfulbooker/BookingApi';
import { env } from '../config/env';
import { validCredentials } from '../data/restfulbooker.data';
import { CleanupStack } from '../utils/helpers';

export interface Booker {
  client: ApiClient;
  auth: AuthApi;
  bookings: BookingApi;
}

/** Builds the Restful Booker API helpers on a request context. */
export function createBooker(request: APIRequestContext, token?: string): Booker {
  const client = new ApiClient(request, {
    baseUrl: env.restfulBookerUrl,
    authHeaders: cookieAuth('token'),
    ...(token === undefined ? {} : { token }),
  });
  return { client, auth: new AuthApi(client), bookings: new BookingApi(client) };
}

/** New request context for Restful Booker (also usable in beforeAll/afterAll). */
export function newBookerRequest(apiRequest: APIRequest): Promise<APIRequestContext> {
  return apiRequest.newContext();
}

interface BookerTestFixtures {
  booker: Booker;
  publicBooker: Booker;
}

interface BookerWorkerFixtures {
  bookerToken: string;
}

export const test = base.extend<BookerTestFixtures, BookerWorkerFixtures>({
  bookerToken: [
    async ({ playwright }, use) => {
      const request = await newBookerRequest(playwright.request);
      let token: string;
      try {
        token = await createBooker(request).auth.getToken(validCredentials);
      } finally {
        await request.dispose();
      }
      await use(token);
    },
    { scope: 'worker' },
  ],

  booker: async ({ playwright, bookerToken }, use) => {
    const request = await newBookerRequest(playwright.request);
    await use(createBooker(request, bookerToken));
    await request.dispose();
  },

  publicBooker: async ({ playwright }, use) => {
    const request = await newBookerRequest(playwright.request);
    await use(createBooker(request));
    await request.dispose();
  },

  // Depends on `booker`, so Playwright tears it down first: the registered
  // deletes run while the authenticated connection is still open.
  cleanup: async ({ booker: _openWhileCleaningUp }, use) => {
    const stack = new CleanupStack();
    await use(stack);
    await stack.runAll();
  },
});

export { expect };
