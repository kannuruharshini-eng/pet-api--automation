import { APIRequestContext, APIResponse } from '@playwright/test';
import { InvalidUserPayload, User } from '../types/user.types';

/**
 * Thin, typed wrapper around the /user endpoints of the Swagger Petstore API.
 *
 * NOTE ON PATHS: every path below is relative WITHOUT a leading slash ('user',
 * not '/user') — required for baseURL ('.../v2/') to resolve correctly.
 * See the comment in playwright.config.ts for why.
 */
export class UserApi {
  constructor(private readonly request: APIRequestContext) {}

  /** POST /user — Create user */
  async createUser(payload: User | InvalidUserPayload): Promise<APIResponse> {
    return this.request.post('user', { data: payload });
  }

  /** POST /user/createWithArray — Creates list of users with given input array */
  async createUsersWithArray(payload: (User | InvalidUserPayload)[]): Promise<APIResponse> {
    return this.request.post('user/createWithArray', { data: payload });
  }

  /** POST /user/createWithList — Creates list of users with given input list */
  async createUsersWithList(payload: (User | InvalidUserPayload)[]): Promise<APIResponse> {
    return this.request.post('user/createWithList', { data: payload });
  }

  /** GET /user/{username} — Get user by user name */
  async getUserByUsername(username: string): Promise<APIResponse> {
    return this.request.get(`user/${username}`);
  }

  /** PUT /user/{username} — Update user */
  async updateUser(username: string, payload: User | InvalidUserPayload): Promise<APIResponse> {
    return this.request.put(`user/${username}`, { data: payload });
  }

  /** DELETE /user/{username} — Delete user */
  async deleteUser(username: string): Promise<APIResponse> {
    return this.request.delete(`user/${username}`);
  }

  /** GET /user/login?username=...&password=... */
  async login(username: string, password: string): Promise<APIResponse> {
    return this.request.get(
      `user/login?username=${encodeURIComponent(username)}&password=${encodeURIComponent(
        password
      )}`
    );
  }

  /** GET /user/login with a raw, caller-controlled query string (for missing-param cases) */
  async loginRaw(queryString: string): Promise<APIResponse> {
    return this.request.get(`user/login${queryString ? `?${queryString}` : ''}`);
  }

  /** GET /user/logout */
  async logout(): Promise<APIResponse> {
    return this.request.get('user/logout');
  }

  /** Send a raw/malformed JSON body — used for malformed-payload negative tests */
  async createUserRaw(rawBody: string, contentType = 'application/json'): Promise<APIResponse> {
    return this.request.post('user', {
      headers: { 'Content-Type': contentType },
      data: rawBody,
    });
  }
}
