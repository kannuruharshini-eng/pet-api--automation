import { User } from '../types/user.types';

/** Collision-free username, same generation scheme used for pet/order ids elsewhere. */
export function uniqueUsername(prefix = 'user'): string {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
}

export function fullValidUser(overrides: Partial<User> = {}): User {
  const username = overrides.username ?? uniqueUsername();
  return {
    id: Number(`${Date.now()}`.slice(0, 10)),
    username,
    firstName: 'John',
    lastName: 'Doe',
    email: `${username}@example.com`,
    password: 'P@ssw0rd123',
    phone: '+64-21-555-0100',
    userStatus: 1,
    ...overrides,
  };
}

/** Only the field the schema effectively requires for a lookup-able record */
export function minimalValidUser(overrides: Partial<User> = {}): User {
  return {
    username: uniqueUsername('minimal'),
    ...overrides,
  };
}

export function userWithUnicodeAndSpecialChars(): User {
  const username = uniqueUsername('unicode');
  return {
    username,
    firstName: `José-🐕-<script>alert(1)</script>-日本語`,
    lastName: `O'Neil-Müller`,
    email: `${username}@example.com`,
    password: 'P@ssw0rd123',
    userStatus: 1,
  };
}

export function userWithVeryLongUsername(): User {
  return {
    username: `${uniqueUsername('long')}${'x'.repeat(2000)}`,
    firstName: 'Long',
    lastName: 'Username',
    email: 'long@example.com',
    password: 'password',
    userStatus: 1,
  };
}

export function userWithInvalidEmailFormat(): User {
  return fullValidUser({ email: 'not-an-email' });
}

export function userWithNegativeStatus(): User {
  return fullValidUser({ userStatus: -1 });
}

export function userWithZeroStatus(): User {
  return fullValidUser({ userStatus: 0 });
}

export function batchOfUsers(count = 3, prefix = 'batch'): User[] {
  return Array.from({ length: count }, (_, i) =>
    fullValidUser({ username: uniqueUsername(`${prefix}${i}`) })
  );
}
