/**
 * ApiClient: a thin, typed wrapper around Playwright's APIRequestContext.
 *
 * What it adds on top of the raw context:
 *   - Full URLs built from env.apiUrl (avoids the baseURL "/api" path gotcha)
 *   - Automatic `Authorization` header once a token is set
 *   - Retry with exponential backoff, ONLY for 429 and 5xx responses
 *   - Optional status-code assertion (`expectedStatus`)
 *   - Optional runtime schema validation with zod (`schema`), which also
 *     gives the response body its TypeScript type
 *
 * Endpoint classes (one per resource, e.g. src/api/endpoints/UserApi.ts)
 * should wrap this client; tests should
 * normally talk to the endpoint classes, not to ApiClient directly.
 */
import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { z } from 'zod';
import { env } from '../config/env';
import { backoffDelayMs, delay, isRetryableStatus, joinUrl } from '../utils/helpers';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * JSON request body. Endpoint classes narrow this with their own payload
 * types (e.g. CreateUserPayload), which is where request typing happens.
 */
export type RequestBody = object | string;

/** Query-string values accepted by Playwright. */
export type QueryParams = Record<string, string | number | boolean>;

export interface RequestOptions {
  /** Query string parameters, e.g. { page: 1 } -> ?page=1 */
  params?: QueryParams;
  /** Extra headers for this request only. */
  headers?: Record<string, string>;
  /** Assert the response status. Fails the test with a readable message otherwise. */
  expectedStatus?: number | readonly number[];
  /** How many times to retry on 429/5xx. Defaults to the client's setting (3). */
  maxRetries?: number;
  /** Set to false to send the request WITHOUT auth headers (login, negative tests). */
  auth?: boolean;
}

/** RequestOptions plus a zod schema: the response body gets the schema's type. */
export interface TypedRequestOptions<T> extends RequestOptions {
  schema: z.ZodType<T>;
}

export interface ApiResponse<T> {
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  /** Parsed JSON (or raw text if the body is not JSON, null if empty). */
  body: T;
  url: string;
  method: HttpMethod;
  /** Number of attempts used, 1 = no retry was needed. */
  attempts: number;
  /** Response time in ms of the final attempt (retries and backoff not included). */
  durationMs: number;
}

/** Turns a token into the headers that carry it. */
export type AuthHeaderBuilder = (token: string) => Record<string, string>;

/** Default: `Authorization: <API_AUTH_SCHEME> <token>`, e.g. "Bearer abc". */
export const bearerAuth: AuthHeaderBuilder = (token) => ({
  Authorization: `${env.apiAuthScheme} ${token}`.trim(),
});

/** Token sent as a cookie: `Cookie: <name>=<token>` (e.g. Restful Booker). */
export function cookieAuth(cookieName = 'token'): AuthHeaderBuilder {
  return (token) => ({ Cookie: `${cookieName}=${token}` });
}

export interface ApiClientOptions {
  /** API root. Defaults to env.apiUrl. */
  baseUrl?: string;
  /** Pre-existing auth token, e.g. from the worker-scoped login fixture. */
  token?: string;
  /** How the token is sent. Defaults to bearerAuth. */
  authHeaders?: AuthHeaderBuilder;
  /** Default retry count for 429/5xx. */
  maxRetries?: number;
}

export interface Credentials {
  email: string;
  password: string;
}

const DEFAULT_MAX_RETRIES = 3;

export class ApiClient {
  private readonly baseUrl: string;
  private readonly maxRetries: number;
  private readonly authHeaders: AuthHeaderBuilder;
  private token: string | undefined;

  constructor(
    private readonly request: APIRequestContext,
    options: ApiClientOptions = {},
  ) {
    this.baseUrl = options.baseUrl ?? env.apiUrl;
    this.maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
    this.authHeaders = options.authHeaders ?? bearerAuth;
    this.token = options.token;
  }

  // ---------------------------------------------------------------------------
  // Auth
  // ---------------------------------------------------------------------------

  /**
   * Logs in through the API and stores the token on this client.
   * The login path and token field come from env (API_LOGIN_PATH,
   * API_TOKEN_FIELD) so this works for most token-based APIs unchanged.
   */
  async login(credentials: Credentials): Promise<string> {
    const body = { [env.apiLoginUserField]: credentials.email, password: credentials.password };
    const response = await this.post(env.apiLoginPath, body, {
      auth: false,
      expectedStatus: [200, 201],
      schema: z.record(z.string(), z.unknown()),
    });
    const token = readPath(response.body, env.apiTokenField);
    if (typeof token !== 'string' || token.length === 0) {
      throw new Error(
        `Login response has no string at "${env.apiTokenField}". ` +
          'Set API_TOKEN_FIELD to the token location, e.g. "data.accessToken".',
      );
    }
    this.token = token;
    return token;
  }

  setToken(token: string): void {
    this.token = token;
  }

  clearToken(): void {
    this.token = undefined;
  }

  // ---------------------------------------------------------------------------
  // HTTP verbs. Pass `schema` to get a validated, typed body; without it
  // the body is `unknown` and must be checked before use.
  // ---------------------------------------------------------------------------

  get<T>(path: string, options: TypedRequestOptions<T>): Promise<ApiResponse<T>>;
  get(path: string, options?: RequestOptions): Promise<ApiResponse<unknown>>;
  get<T>(path: string, options?: RequestOptions & { schema?: z.ZodType<T> }) {
    return this.send<T>('GET', path, undefined, options);
  }

  post<T>(
    path: string,
    body: RequestBody,
    options: TypedRequestOptions<T>,
  ): Promise<ApiResponse<T>>;
  post(path: string, body: RequestBody, options?: RequestOptions): Promise<ApiResponse<unknown>>;
  post<T>(path: string, body: RequestBody, options?: RequestOptions & { schema?: z.ZodType<T> }) {
    return this.send<T>('POST', path, body, options);
  }

  put<T>(path: string, body: RequestBody, options: TypedRequestOptions<T>): Promise<ApiResponse<T>>;
  put(path: string, body: RequestBody, options?: RequestOptions): Promise<ApiResponse<unknown>>;
  put<T>(path: string, body: RequestBody, options?: RequestOptions & { schema?: z.ZodType<T> }) {
    return this.send<T>('PUT', path, body, options);
  }

  patch<T>(
    path: string,
    body: RequestBody,
    options: TypedRequestOptions<T>,
  ): Promise<ApiResponse<T>>;
  patch(path: string, body: RequestBody, options?: RequestOptions): Promise<ApiResponse<unknown>>;
  patch<T>(path: string, body: RequestBody, options?: RequestOptions & { schema?: z.ZodType<T> }) {
    return this.send<T>('PATCH', path, body, options);
  }

  delete<T>(path: string, options: TypedRequestOptions<T>): Promise<ApiResponse<T>>;
  delete(path: string, options?: RequestOptions): Promise<ApiResponse<unknown>>;
  delete<T>(path: string, options?: RequestOptions & { schema?: z.ZodType<T> }) {
    return this.send<T>('DELETE', path, undefined, options);
  }

  // ---------------------------------------------------------------------------
  // Internals
  // ---------------------------------------------------------------------------

  private async send<T>(
    method: HttpMethod,
    path: string,
    body: unknown,
    options: RequestOptions & { schema?: z.ZodType<T> } = {},
  ): Promise<ApiResponse<T>> {
    const url = joinUrl(this.baseUrl, path);
    const maxRetries = options.maxRetries ?? this.maxRetries;

    let response: APIResponse;
    let attempt = 0;
    let durationMs: number;
    // Attempt 0 is the original request; attempts 1..maxRetries are retries.
    for (;;) {
      const startedAt = performance.now();
      response = await this.request.fetch(url, {
        method,
        headers: this.buildHeaders(options, body !== undefined),
        params: options.params,
        data: body,
        // We assert status ourselves so we can retry and give better errors.
        failOnStatusCode: false,
      });
      durationMs = Math.round(performance.now() - startedAt);
      if (!isRetryableStatus(response.status()) || attempt >= maxRetries) break;
      await delay(backoffDelayMs(attempt, undefined, undefined, response.headers()['retry-after']));
      attempt += 1;
    }

    const parsedBody = await parseBody(response);
    const context = `${method} ${url} -> ${response.status()}`;

    if (options.expectedStatus !== undefined) {
      const expected = toArray(options.expectedStatus);
      expect(
        expected,
        `${context}: expected status ${expected.join(' or ')}. Body: ${preview(parsedBody)}`,
      ).toContain(response.status());
    }

    let typedBody: T;
    if (options.schema) {
      const result = options.schema.safeParse(parsedBody);
      if (!result.success) {
        throw new Error(
          `${context}: response does not match schema.\n${z.prettifyError(result.error)}\n` +
            `Body: ${preview(parsedBody)}`,
        );
      }
      typedBody = result.data;
    } else {
      // No schema: the overload signatures expose this as `unknown`,
      // so callers cannot use it without checking it first.
      typedBody = parsedBody as T;
    }

    return {
      status: response.status(),
      ok: response.ok(),
      headers: response.headers(),
      body: typedBody,
      url,
      method,
      attempts: attempt + 1,
      durationMs,
    };
  }

  private buildHeaders(options: RequestOptions, hasBody: boolean): Record<string, string> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (hasBody) headers['Content-Type'] = 'application/json';
    const auth = options.auth !== false && this.token ? this.authHeaders(this.token) : {};
    return { ...headers, ...auth, ...options.headers };
  }
}

// -----------------------------------------------------------------------------
// Module-private helpers
// -----------------------------------------------------------------------------

function toArray(value: number | readonly number[]): readonly number[] {
  return typeof value === 'number' ? [value] : value;
}

/** Reads JSON when possible, falls back to text, returns null for empty bodies. */
async function parseBody(response: APIResponse): Promise<unknown> {
  const text = await response.text();
  if (text.length === 0) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

/** Reads a dot-separated path, e.g. "data.accessToken", from an unknown value. */
function readPath(value: unknown, dottedPath: string): unknown {
  return dottedPath.split('.').reduce<unknown>((current, key) => {
    if (current !== null && typeof current === 'object' && key in current) {
      return (current as Record<string, unknown>)[key];
    }
    return undefined;
  }, value);
}

/** Short body preview for error messages. */
function preview(body: unknown, max = 500): string {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return text.length > max ? `${text.slice(0, max)}...` : text;
}
