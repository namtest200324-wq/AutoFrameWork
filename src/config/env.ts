/**
 * Single source of truth for environment configuration.
 *
 * Load order (first value found wins, nothing is overwritten):
 *   1. Real environment variables (CI secrets, shell exports)
 *   2. .env.<TEST_ENV>   e.g. .env.staging when TEST_ENV=staging
 *   3. .env              local defaults
 *
 * Everything else in the framework imports `env` from here: never read
 * process.env directly in pages, API classes or tests.
 */
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

export const TEST_ENVIRONMENTS = ['local', 'dev', 'staging', 'prod'] as const;
export type TestEnvironment = (typeof TEST_ENVIRONMENTS)[number];

function resolveTestEnvironment(raw: string | undefined): TestEnvironment {
  const value = (raw ?? 'local').toLowerCase();
  const match = TEST_ENVIRONMENTS.find((name) => name === value);
  if (!match) {
    throw new Error(`Unknown TEST_ENV "${raw}". Use one of: ${TEST_ENVIRONMENTS.join(', ')}`);
  }
  return match;
}

const testEnv = resolveTestEnvironment(process.env.TEST_ENV);
const rootDir = path.resolve(__dirname, '..', '..');

// dotenv never overrides a variable that is already set, so loading the
// specific file first gives it priority over the generic .env file.
for (const file of [`.env.${testEnv}`, '.env']) {
  const fullPath = path.join(rootDir, file);
  if (fs.existsSync(fullPath)) {
    dotenv.config({ path: fullPath, quiet: true });
  }
}

function readString(name: string, fallback: string): string {
  const value = process.env[name]?.trim();
  return value ? value : fallback;
}

function readNumber(name: string, fallback: number, { allowZero = false } = {}): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number(raw);
  const valid = Number.isFinite(parsed) && (allowZero ? parsed >= 0 : parsed > 0);
  if (!valid) {
    const rule = allowZero ? 'zero or a positive number' : 'a positive number';
    throw new Error(`Environment variable ${name} must be ${rule}, got "${raw}"`);
  }
  return parsed;
}

function readBoolean(name: string, fallback: boolean): boolean {
  const raw = process.env[name]?.trim().toLowerCase();
  if (!raw) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(raw);
}

/** Removes a trailing slash so `${url}${path}` never produces `//`. */
function trimSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

export const env = {
  testEnv,
  isCI: readBoolean('CI', false),

  // --- Application URLs ---
  baseUrl: trimSlash(readString('BASE_URL', 'https://www.saucedemo.com/')),
  apiUrl: trimSlash(readString('API_URL', 'http://localhost:3000/api')),

  // --- Default account (used by apiContext for API auth) ---
  userEmail: readString('USER_EMAIL', ''),
  userPassword: readString('USER_PASSWORD', ''),

  // --- API auth contract ---
  apiLoginPath: readString('API_LOGIN_PATH', '/auth/login'),
  /** Body field the login endpoint expects for the user, e.g. 'email' or 'username'. */
  apiLoginUserField: readString('API_LOGIN_USER_FIELD', 'email'),
  apiTokenField: readString('API_TOKEN_FIELD', 'token'),
  apiAuthScheme: readString('API_AUTH_SCHEME', 'Bearer'),

  // --- UI ---
  /** Attribute used by page.getByTestId(): data-testid unless your app differs. */
  testIdAttribute: readString('TEST_ID_ATTRIBUTE', 'data-testid'),

  // --- Run behaviour ---
  headless: readBoolean('HEADLESS', true),
  /** Delay in ms before every browser action, to watch tests run. 0 = off. */
  slowMo: readNumber('SLOW_MO', 0, { allowZero: true }),
  expectTimeout: readNumber('EXPECT_TIMEOUT', 10_000),
  slowTimeout: readNumber('SLOW_TIMEOUT', 30_000),
  testEmailDomain: readString('TEST_EMAIL_DOMAIN', 'example.com'),

  // --- SauceDemo (public demo app, own Playwright project) ---
  sauceDemoUrl: trimSlash(readString('SAUCE_DEMO_URL', 'https://www.saucedemo.com')),

  // --- Restful Booker (public demo API, own Playwright project) ---
  restfulBookerUrl: trimSlash(
    readString('RESTFUL_BOOKER_URL', 'https://restful-booker.herokuapp.com'),
  ),
  // Public demo credentials published by Restful Booker; override in .env if needed.
  bookerUsername: readString('BOOKER_USERNAME', 'admin'),
  bookerPassword: readString('BOOKER_PASSWORD', 'password123'),
} as const;

export type Env = typeof env;

/**
 * Call this right before credentials are needed. It is deliberately not
 * run at import time, so `playwright test --list` works without a .env file.
 */
export function requireCredentials(): { email: string; password: string } {
  if (!env.userEmail || !env.userPassword) {
    throw new Error(
      'USER_EMAIL and USER_PASSWORD must be set. Copy .env.example to .env and fill them in.',
    );
  }
  return { email: env.userEmail, password: env.userPassword };
}
