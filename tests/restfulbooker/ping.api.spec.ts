/**
 * Restful Booker health check: API01.
 */
import { test, expect } from '../../src/fixtures/restfulbooker.fixture';
import { MAX_PING_MS, responses } from '../../src/data/restfulbooker.data';

test.describe('Restful Booker - Health', { tag: '@api' }, () => {
  test('API01 - Health check', { tag: ['@smoke', '@regression'] }, async ({ publicBooker }) => {
    const response = await publicBooker.bookings.ping();

    expect(response.status).toBe(201);
    // Plain text, not JSON.
    expect(response.headers['content-type']).toContain('text/plain');
    expect(response.body).toBe(responses.created);
    expect(response.durationMs).toBeLessThan(MAX_PING_MS);
  });
});
