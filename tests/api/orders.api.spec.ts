/**
 * Orders API tests.
 *
 * Shows explicit beforeEach/afterEach setup + cleanup: every test gets its
 * own owner user, and everything created is deleted afterwards (orders
 * first, then the user, because the cleanup stack runs newest-first).
 */
import { test, expect } from '../../src/fixtures/base.fixture';
import {
  buildOrder,
  buildOrderItem,
  expectedOrderTotal,
  buildUser,
} from '../../src/utils/dataFactory';
import type { User } from '../../src/api/endpoints/UserApi';

test.describe('Orders API', { tag: '@api' }, () => {
  let owner: User;

  test.beforeEach(async ({ apiContext, cleanup }) => {
    owner = await apiContext.users.create(buildUser());
    cleanup.add(`owner user ${owner.id}`, () => apiContext.users.deleteIfExists(owner.id));
  });

  test.afterEach(({ cleanup }, testInfo) => {
    // The cleanup fixture runs the deletes after this hook. Logging the count
    // makes leftover data easy to trace in the report.
    testInfo.annotations.push({
      type: 'cleanup',
      description: `${cleanup.size} item(s) to delete`,
    });
  });

  test(
    'create, read, update and delete an order',
    { tag: ['@smoke', '@regression'] },
    async ({ apiContext, cleanup }) => {
      const { orders } = apiContext;
      const payload = buildOrder(owner.id);

      const created = await orders.create(payload);
      cleanup.add(`order ${created.id}`, () => orders.deleteIfExists(created.id));

      expect(created.userId).toEqual(owner.id);
      expect(created.status).toBe('pending');
      expect(created.items).toHaveLength(payload.items.length);
      expect(created.total).toBeCloseTo(expectedOrderTotal(payload.items), 2);

      const fetched = await orders.getById(created.id);
      expect(fetched).toEqual(created);

      const paid = await orders.updateStatus(created.id, 'paid');
      expect(paid.status).toBe('paid');

      const newItems = [buildOrderItem({ quantity: 3 })];
      const replaced = await orders.replace(created.id, {
        userId: owner.id,
        items: newItems,
        status: 'shipped',
      });
      expect(replaced.items).toHaveLength(1);
      expect(replaced.total).toBeCloseTo(expectedOrderTotal(newItems), 2);

      await orders.delete(created.id);
      expect((await orders.findById(created.id)).status).toBe(404);
    },
  );

  test(
    'lists only the orders of the given user',
    { tag: '@regression' },
    async ({ apiContext, cleanup }) => {
      const { orders } = apiContext;
      const first = await orders.create(buildOrder(owner.id));
      cleanup.add(`order ${first.id}`, () => orders.deleteIfExists(first.id));
      const second = await orders.create(buildOrder(owner.id));
      cleanup.add(`order ${second.id}`, () => orders.deleteIfExists(second.id));

      const list = await orders.listByUser(owner.id);

      expect(list.map((order) => order.id)).toEqual(expect.arrayContaining([first.id, second.id]));
      for (const order of list) {
        expect(order.userId).toEqual(owner.id);
      }
    },
  );
});
