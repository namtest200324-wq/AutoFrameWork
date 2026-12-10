/**
 * Test data factory.
 *
 * Every builder returns NEW, UNIQUE data on each call, so parallel tests and
 * repeated runs never collide (e.g. "email already exists").
 * Pass `overrides` to pin only the fields a test cares about:
 *
 *   const user = buildUser({ role: 'admin' });
 */
import { randomBytes } from 'node:crypto';
import { env } from '../config/env';
import type { CreateOrderPayload, OrderItem } from '../api/endpoints/OrderApi';
import type { CreateUserPayload, Id } from '../api/endpoints/UserApi';
import { pickRandom, randomInt, uniqueId } from './helpers';

const FIRST_NAMES = [
  'Ava',
  'Liam',
  'Mia',
  'Noah',
  'Zoe',
  'Ethan',
  'Lena',
  'Omar',
  'Yuki',
  'Ravi',
] as const;
const LAST_NAMES = [
  'Nguyen',
  'Smith',
  'Garcia',
  'Kim',
  'Patel',
  'Novak',
  'Silva',
  'Haddad',
] as const;
const PRODUCTS = ['SKU-BOOK', 'SKU-PEN', 'SKU-MUG', 'SKU-LAMP', 'SKU-BAG'] as const;

/** Prefix that marks data as automation-owned, so leftovers are easy to find and purge. */
export const TEST_DATA_PREFIX = 'qa-auto';

/** Unique email on the configured test domain, e.g. qa-auto-lx2k9a1b2c3d@example.com */
export function uniqueEmail(domain: string = env.testEmailDomain): string {
  return `${uniqueId(TEST_DATA_PREFIX)}@${domain}`.toLowerCase();
}

/** Strong random password that satisfies common complexity rules. */
export function buildPassword(): string {
  return `Qa!${randomBytes(9).toString('base64url')}9a`;
}

/** Realistic-looking, unique full name. */
export function buildFullName(): string {
  return `${pickRandom(FIRST_NAMES)} ${pickRandom(LAST_NAMES)} ${uniqueId().slice(-6)}`;
}

export function buildUser(overrides: Partial<CreateUserPayload> = {}): CreateUserPayload {
  return {
    name: buildFullName(),
    email: uniqueEmail(),
    password: buildPassword(),
    ...overrides,
  };
}

export function buildOrderItem(overrides: Partial<OrderItem> = {}): OrderItem {
  return {
    productId: pickRandom(PRODUCTS),
    quantity: randomInt(1, 5),
    // Two decimals, between 1.00 and 99.99
    unitPrice: randomInt(100, 9999) / 100,
    ...overrides,
  };
}

export function buildOrder(
  userId: Id,
  overrides: Partial<CreateOrderPayload> = {},
): CreateOrderPayload {
  return {
    userId,
    items: [buildOrderItem(), buildOrderItem()],
    status: 'pending',
    ...overrides,
  };
}

/** Sum of quantity * unitPrice, rounded to cents: use it to verify server totals. */
export function expectedOrderTotal(items: readonly OrderItem[]): number {
  const total = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  return Math.round(total * 100) / 100;
}
