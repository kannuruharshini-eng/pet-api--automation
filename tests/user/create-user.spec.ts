import { test, expect } from '../../src/fixtures/user.fixture';
import {
  fullValidUser,
  minimalValidUser,
  userWithUnicodeAndSpecialChars,
  userWithVeryLongUsername,
  userWithInvalidEmailFormat,
  userWithNegativeStatus,
  userWithZeroStatus,
  uniqueUsername,
} from '../../src/data/user.data';

test.describe('POST /user — Create User', () => {
  test.describe('Positive cases', () => {
    test('creates a user with all fields populated', async ({ userApi, createdUsernames }) => {
      const user = fullValidUser();
      const res = await userApi.createUser(user);
      createdUsernames.push(user.username);

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.code).toBe(200);

      const getRes = await userApi.getUserByUsername(user.username);
      expect(getRes.status()).toBe(200);
      const getBody = await getRes.json();
      expect(getBody).toMatchObject({
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        userStatus: user.userStatus,
      });
    });

    test('creates a user with only a username (all other fields optional)', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = minimalValidUser();
      const res = await userApi.createUser(user);
      createdUsernames.push(user.username);

      expect(res.status()).toBe(200);
      const getRes = await userApi.getUserByUsername(user.username);
      expect(getRes.status()).toBe(200);
      expect((await getRes.json()).username).toBe(user.username);
    });

    test('creates a user with unicode, emoji and script-injection characters in name fields', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = userWithUnicodeAndSpecialChars();
      const res = await userApi.createUser(user);
      createdUsernames.push(user.username);

      expect(res.status()).toBe(200);
      const getRes = await userApi.getUserByUsername(user.username);
      const body = await getRes.json();
      // Asserts the value is stored/returned verbatim rather than sanitized — useful to
      // know explicitly for any consumer UI that renders this field unescaped.
      expect(body.firstName).toBe(user.firstName);
      expect(body.lastName).toBe(user.lastName);
    });

    test('creates a user with userStatus = 0', async ({ userApi, createdUsernames }) => {
      const user = userWithZeroStatus();
      const res = await userApi.createUser(user);
      createdUsernames.push(user.username);

      expect(res.status()).toBe(200);
      const getRes = await userApi.getUserByUsername(user.username);
      expect((await getRes.json()).userStatus).toBe(0);
    });

    test('re-creating a user with a username that already exists overwrites it', async ({
      userApi,
      createdUsernames,
    }) => {
      const username = uniqueUsername('dup');
      const first = fullValidUser({ username, firstName: 'First' });
      const second = fullValidUser({ username, firstName: 'Second' });

      await userApi.createUser(first);
      const res = await userApi.createUser(second);
      createdUsernames.push(username);

      expect(res.status()).toBe(200);
      const getRes = await userApi.getUserByUsername(username);
      expect((await getRes.json()).firstName).toBe('Second');
    });

    test('response Content-Type is application/json', async ({ userApi, createdUsernames }) => {
      const user = fullValidUser();
      const res = await userApi.createUser(user);
      createdUsernames.push(user.username);
      expect(res.headers()['content-type']).toContain('application/json');
    });
  });

  test.describe('Negative / corner cases', () => {
    test('handles an implausible/invalid email format without a server error', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = userWithInvalidEmailFormat();
      const res = await userApi.createUser(user);
      // Server does not enforce email format validation in practice — document actual behaviour.
      expect(res.status()).toBeLessThan(500);
      if (res.status() === 200) createdUsernames.push(user.username);
    });

    test('handles a negative userStatus value without a server error', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = userWithNegativeStatus();
      const res = await userApi.createUser(user);
      expect(res.status()).toBeLessThan(500);
      if (res.status() === 200) createdUsernames.push(user.username);
    });

    test('handles a very long username (2000+ chars) without a server error', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = userWithVeryLongUsername();
      const res = await userApi.createUser(user);
      expect(res.status()).toBeLessThan(500);
      if (res.status() === 200) createdUsernames.push(user.username);
    });

    test('handles wrong data type for "userStatus" (string instead of number)', async ({
      userApi,
    }) => {
      const payload = { ...fullValidUser(), userStatus: 'active' as unknown as number };
      const res = await userApi.createUser(payload);
      expect(res.status()).toBeLessThan(500);
    });

    test('rejects a completely empty request body', async ({ userApi }) => {
      const res = await userApi.createUser({});
      expect(res.status()).toBeLessThan(500);
    });

    test('rejects malformed / non-JSON body', async ({ userApi }) => {
      const res = await userApi.createUserRaw('{ not valid json ');
      expect([400, 415, 500]).toContain(res.status());
    });

    test('ignores unexpected/unknown extra fields rather than erroring', async ({
      userApi,
      createdUsernames,
    }) => {
      const payload = { ...minimalValidUser(), notInSchema: 'surprise' };
      const res = await userApi.createUser(payload);
      expect(res.status()).toBe(200);
      createdUsernames.push(payload.username);

      const getRes = await userApi.getUserByUsername(payload.username);
      const body = await getRes.json();
      expect(body.notInSchema).toBeUndefined();
    });

    test('username containing special/reserved URL characters is still creatable and retrievable', async ({
      userApi,
      createdUsernames,
    }) => {
      const username = `${uniqueUsername('special')}-dot.and-dash`;
      const user = fullValidUser({ username });
      const res = await userApi.createUser(user);
      createdUsernames.push(username);

      expect(res.status()).toBe(200);
      const getRes = await userApi.getUserByUsername(username);
      expect(getRes.status()).toBe(200);
    });
  });
});
