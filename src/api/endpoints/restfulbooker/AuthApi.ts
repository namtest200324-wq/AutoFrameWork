/**
 * Restful Booker: POST /auth
 *
 * Quirk: the API answers 200 even for bad credentials. Success returns
 * { token }, failure returns { reason: "Bad credentials" }. So the status
 * code alone says nothing: always check the body.
 */
import { z } from 'zod';
import type { ApiClient, ApiResponse } from '../../ApiClient';

export interface BookerCredentials {
  username: string;
  password: string;
}

export const TokenResponseSchema = z.object({ token: z.string().min(1) }).strict();
export const AuthFailureSchema = z.object({ reason: z.string().min(1) }).strict();
export const AuthResponseSchema = z.union([TokenResponseSchema, AuthFailureSchema]);
export type AuthResponse = z.infer<typeof AuthResponseSchema>;

export class AuthApi {
  static readonly path = '/auth';

  constructor(private readonly client: ApiClient) {}

  /** Raw call: status asserted (always 200), body validated as token OR failure. */
  createToken(credentials: BookerCredentials): Promise<ApiResponse<AuthResponse>> {
    return this.client.post(AuthApi.path, credentials, {
      auth: false,
      expectedStatus: 200,
      schema: AuthResponseSchema,
    });
  }

  /** Returns a token, or fails with the API's reason (e.g. "Bad credentials"). */
  async getToken(credentials: BookerCredentials): Promise<string> {
    const { body } = await this.createToken(credentials);
    if ('reason' in body) {
      throw new Error(`Restful Booker refused the credentials: ${body.reason}`);
    }
    return body.token;
  }
}
