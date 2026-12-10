/**
 * Test data factory: generic builders for unique fake data.
 *
 * Every builder returns NEW, UNIQUE data on each call, so parallel tests and
 * repeated runs never collide (e.g. "email already exists"). Add app-specific
 * builders here (buildUser, buildOrder, ...) as you automate an app with
 * create flows. Fixed, published test data belongs in src/data/ instead.
 */
import { randomBytes } from 'node:crypto';
import { env } from '../config/env';
import { pickRandom, uniqueId } from './helpers';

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

export function buildFirstName(): string {
  return pickRandom(FIRST_NAMES);
}

export function buildLastName(): string {
  return pickRandom(LAST_NAMES);
}

/** Realistic-looking, unique full name. */
export function buildFullName(): string {
  return `${buildFirstName()} ${buildLastName()} ${uniqueId().slice(-6)}`;
}

/** Five-digit US-style zip code. */
export function buildZipCode(): string {
  return String(10000 + Math.floor(Math.random() * 90000));
}
