/**
 * Small, framework-agnostic helpers shared by the API and UI layers.
 */
import { randomUUID } from 'node:crypto';

/**
 * Promise-based delay.
 *
 * Used ONLY by the API retry/backoff logic. UI code must never wait for a
 * fixed time: rely on locators, auto-waiting and web-first expect() instead.
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry is allowed only for throttling (429) and server errors (5xx).
 * Every other 4xx means the request itself is wrong, so retrying would
 * just hide a real bug.
 */
export function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

/**
 * Exponential backoff with a little jitter: ~500ms, ~1s, ~2s, ...
 * If the server sent a Retry-After header (seconds), that value wins.
 */
export function backoffDelayMs(
  attempt: number,
  baseMs = 500,
  maxMs = 10_000,
  retryAfterHeader?: string,
): number {
  const retryAfterSeconds = retryAfterHeader ? Number(retryAfterHeader) : Number.NaN;
  if (Number.isFinite(retryAfterSeconds) && retryAfterSeconds >= 0) {
    return Math.min(retryAfterSeconds * 1000, maxMs);
  }
  const exponential = baseMs * 2 ** attempt;
  const jitter = Math.floor(Math.random() * baseMs * 0.2);
  return Math.min(exponential + jitter, maxMs);
}

/** Short unique id, safe for emails, names and order references. */
export function uniqueId(prefix = ''): string {
  const id = `${Date.now().toString(36)}${randomUUID().replace(/-/g, '').slice(0, 8)}`;
  return prefix ? `${prefix}-${id}` : id;
}

/** Picks a random element from a non-empty list. */
export function pickRandom<T>(items: readonly [T, ...T[]]): T {
  const index = Math.floor(Math.random() * items.length);
  return items[index] ?? items[0];
}

/** Random integer between min and max, both inclusive. */
export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Joins a base URL and a path without doubling or dropping slashes. */
export function joinUrl(base: string, pathname: string): string {
  return `${base.replace(/\/+$/, '')}/${pathname.replace(/^\/+/, '')}`;
}

/** Narrows an unknown error to a readable message. */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Collects cleanup actions during a test and runs them in reverse order
 * (last created, first deleted), so children are removed before parents.
 * One failing cleanup does not stop the others; all errors are reported.
 */
export class CleanupStack {
  private readonly tasks: { label: string; run: () => Promise<void> }[] = [];

  add(label: string, run: () => Promise<void>): void {
    this.tasks.push({ label, run });
  }

  get size(): number {
    return this.tasks.length;
  }

  async runAll(): Promise<void> {
    const failures: string[] = [];
    for (let task = this.tasks.pop(); task; task = this.tasks.pop()) {
      try {
        await task.run();
      } catch (error) {
        failures.push(`${task.label}: ${errorMessage(error)}`);
      }
    }
    if (failures.length > 0) {
      throw new Error(`Cleanup failed for ${failures.length} item(s):\n${failures.join('\n')}`);
    }
  }
}

/**
 * Reads the first money amount in a text: "$29.99" -> 29.99,
 * "Item total: $39.98" -> 39.98. Throws if there is no amount.
 */
export function parseMoney(text: string): number {
  const match = /-?\d[\d,]*(?:\.\d+)?/.exec(text);
  if (!match) throw new Error(`No money amount found in "${text}"`);
  return Number(match[0].replace(/,/g, ''));
}

/** Rounds to cents, avoiding floating point noise (0.1 + 0.2). */
export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}
