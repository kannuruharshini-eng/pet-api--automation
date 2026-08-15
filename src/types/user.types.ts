export interface User {
  id?: number;
  username: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  phone?: string;
  /** Documented as a generic int32 status code, no fixed enum in the spec */
  userStatus?: number;
}

// Loosened variant used to deliberately construct invalid / malformed payloads
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type InvalidUserPayload = Record<string, any>;

export interface LoginResult {
  status: number;
  message: string;
  rateLimit: string | null;
  expiresAfter: string | null;
}
