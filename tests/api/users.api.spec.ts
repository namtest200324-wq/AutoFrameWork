/**
 * Users API tests.
 * Example #2 (API CRUD): create -> read -> update (PUT + PATCH) -> delete.
 *
 * Schema + status checks happen inside UserApi; the test asserts the
 * business rules (the data we sent is the data we get back).
 */
import { test, expect } from '../../src/fixtures/base.fixture';
import { buildFullName, buildUser, uniqueEmail } from '../../src/utils/dataFactory';
import type { Id } from '../../src/api/endpoints/UserApi';

test.describe('Users API', { tag: '@api' }, () => {
  test(
    'full CRUD lifecycle of a user',
    { tag: ['@smoke', '@regression'] },
    async ({ apiContext, cleanup }) => {
      const { users } = apiContext;
      const payload = buildUser();
      let userId: Id;

      await test.step('create', async () => {
        const created = await users.create(payload);
        userId = created.id;
        // Registered immediately, so the user is removed even if a later step fails.
        cleanup.add(`user ${userId}`, () => users.deleteIfExists(userId));

        expect(created).toMatchObject({ name: payload.name, email: payload.email });
        expect(created).not.toHaveProperty('password');
      });

      await test.step('read', async () => {
        const fetched = await users.getById(userId);
        expect(fetched).toMatchObject({ id: userId, name: payload.name, email: payload.email });
      });

      await test.step('replace (PUT)', async () => {
        const replacement = { name: buildFullName(), email: uniqueEmail() };
        const replaced = await users.replace(userId, replacement);
        expect(replaced).toMatchObject(replacement);
      });

      await test.step('update (PATCH)', async () => {
        const newName = buildFullName();
        const updated = await users.update(userId, { name: newName });
        expect(updated.name).toBe(newName);
      });

      await test.step('delete', async () => {
        await users.delete(userId);
        const afterDelete = await users.findById(userId);
        expect(afterDelete.status).toBe(404);
      });
    },
  );

  test('returns 404 for an unknown user', { tag: '@regression' }, async ({ apiContext }) => {
    const response = await apiContext.users.findById('does-not-exist-000');

    expect(response.status).toBe(404);
    // 4xx responses are never retried, so exactly one attempt is made.
    expect(response.attempts).toBe(1);
  });

  test(
    'rejects a user with an invalid email',
    { tag: '@regression' },
    async ({ apiContext, cleanup }) => {
      const { users } = apiContext;
      const { response, createdId } = await users.tryCreate(buildUser({ email: 'not-an-email' }));
      // If the API wrongly accepts it, still clean up what it created.
      cleanup.add('user with invalid email', () => users.deleteIfCreated(createdId));

      expect([400, 422]).toContain(response.status);
    },
  );
});
