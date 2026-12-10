/**
 * UserApi: every /users call in one place.
 *
 * Each method asserts the status code AND validates the body against a zod
 * schema, then returns typed data. Adjust the schemas and paths below to
 * match your API; tests will not need to change.
 */
import { z } from 'zod';
import type { ApiClient, ApiResponse } from '../ApiClient';

// -----------------------------------------------------------------------------
// Schemas & types
// -----------------------------------------------------------------------------

/** IDs may be numeric or string (UUID) depending on the backend. */
export const IdSchema = z.union([z.string().min(1), z.number().int().nonnegative()]);
export type Id = z.infer<typeof IdSchema>;

export const UserSchema = z.object({
  id: IdSchema,
  name: z.string().min(1),
  email: z.email(),
  role: z.string().optional(),
  createdAt: z.string().optional(),
});
export type User = z.infer<typeof UserSchema>;

export const UserListSchema = z.array(UserSchema);

/** Body sent to create a user. Password is write-only: never in responses. */
export interface CreateUserPayload {
  name: string;
  email: string;
  password: string;
  role?: string;
}

/** PUT replaces the whole resource. */
export type ReplaceUserPayload = Omit<CreateUserPayload, 'password'>;

/** PATCH changes only the fields sent. */
export type UpdateUserPayload = Partial<ReplaceUserPayload>;

// -----------------------------------------------------------------------------
// Endpoint class
// -----------------------------------------------------------------------------

export class UserApi {
  /** Resource path relative to API_URL. Change here if your API differs. */
  static readonly basePath = '/users';

  constructor(private readonly client: ApiClient) {}

  private itemPath(id: Id): string {
    return `${UserApi.basePath}/${encodeURIComponent(String(id))}`;
  }

  async create(payload: CreateUserPayload): Promise<User> {
    const response = await this.client.post(UserApi.basePath, payload, {
      expectedStatus: [200, 201],
      schema: UserSchema,
    });
    return response.body;
  }

  async getById(id: Id): Promise<User> {
    const response = await this.client.get(this.itemPath(id), {
      expectedStatus: 200,
      schema: UserSchema,
    });
    return response.body;
  }

  async list(params?: { page?: number; limit?: number; email?: string }): Promise<User[]> {
    const response = await this.client.get(UserApi.basePath, {
      params,
      expectedStatus: 200,
      schema: UserListSchema,
    });
    return response.body;
  }

  async replace(id: Id, payload: ReplaceUserPayload): Promise<User> {
    const response = await this.client.put(this.itemPath(id), payload, {
      expectedStatus: 200,
      schema: UserSchema,
    });
    return response.body;
  }

  async update(id: Id, payload: UpdateUserPayload): Promise<User> {
    const response = await this.client.patch(this.itemPath(id), payload, {
      expectedStatus: 200,
      schema: UserSchema,
    });
    return response.body;
  }

  async delete(id: Id): Promise<void> {
    await this.client.delete(this.itemPath(id), { expectedStatus: [200, 202, 204] });
  }

  /** Cleanup-safe delete: a 404 (already gone) is not an error. */
  async deleteIfExists(id: Id): Promise<void> {
    await this.client.delete(this.itemPath(id), { expectedStatus: [200, 202, 204, 404] });
  }

  /**
   * Raw GET without assertions, for negative tests
   * (e.g. "a deleted user returns 404").
   */
  findById(id: Id): Promise<ApiResponse<unknown>> {
    return this.client.get(this.itemPath(id));
  }

  /**
   * Raw POST without assertions, for negative tests (invalid payloads).
   * `createdId` is set only if the API (wrongly) created the user, so the
   * test can still clean it up.
   */
  async tryCreate(
    payload: object,
  ): Promise<{ response: ApiResponse<unknown>; createdId: Id | undefined }> {
    const response = await this.client.post(UserApi.basePath, payload);
    const parsed = z.object({ id: IdSchema }).safeParse(response.body);
    const createdId = response.ok && parsed.success ? parsed.data.id : undefined;
    return { response, createdId };
  }

  /** Deletes the user if an id is given; no-op otherwise. */
  async deleteIfCreated(id: Id | undefined): Promise<void> {
    if (id !== undefined) await this.deleteIfExists(id);
  }
}
