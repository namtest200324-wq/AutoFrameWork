/**
 * Restful Booker auth: API03 (invalid credentials).
 * API02 (valid credentials) is the first step of booking-lifecycle.api.spec.ts,
 * because its token is reused by API06-API08.
 */
import { test, expect } from '../../src/fixtures/restfulbooker.fixture';
import { invalidCredentials, responses } from '../../src/data/restfulbooker.data';

test.describe('Restful Booker - Auth', { tag: '@api' }, () => {
  test(
    'API03 - Create auth token with invalid credentials',
    { tag: '@regression' },
    async ({ publicBooker }) => {
      const response = await publicBooker.auth.createToken(invalidCredentials);

      // Quirk: 200 even on failure, so the body is what matters.
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ reason: responses.badCredentials });
      expect(response.body).not.toHaveProperty('token');
    },
  );
});
