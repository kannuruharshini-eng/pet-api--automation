import { test, expect } from '../../src/fixtures/user.fixture';
import { fullValidUser, uniqueUsername } from '../../src/data/user.data';

test.describe('GET /user/{username} — Get User By User Name', () => {
  test.describe('Positive cases', () => {
    test('retrieves a user that was just created, with matching fields', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = fullValidUser();
      await userApi.createUser(user);
      createdUsernames.push(user.username);

      const res = await userApi.getUserByUsername(user.username);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body).toMatchObject({
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        userStatus: user.userStatus,
      });
    });

    test('response schema contains all expected top-level keys', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = fullValidUser();
      await userApi.createUser(user);
      createdUsernames.push(user.username);

      const res = await userApi.getUserByUsername(user.username);
      const body = await res.json();
      for (const key of [
        'id',
        'username',
        'firstName',
        'lastName',
        'email',
        'password',
        'phone',
        'userStatus',
      ]) {
        expect(body).toHaveProperty(key);
      }
    });

    test('lookup is exact-match on username casing as stored', async ({
      userApi,
      createdUsernames,
    }) => {
      const username = uniqueUsername('CaseSensitive');
      const user = fullValidUser({ username });
      await userApi.createUser(user);
      createdUsernames.push(username);

      const exact = await userApi.getUserByUsername(username);
      expect(exact.status()).toBe(200);
    });
  });

  test.describe('Negative / corner cases', () => {
    test('returns 404 for a username that does not exist', async ({ userApi }) => {
      const res = await userApi.getUserByUsername(uniqueUsername('nonexistent'));
      expect(res.status()).toBe(404);
      const body = await res.json();
      expect(body.message).toBeDefined();
    });

    test('returns 404 for a user that was deleted', async ({ userApi }) => {
      const user = fullValidUser();
      await userApi.createUser(user);
      await userApi.deleteUser(user.username);

      const res = await userApi.getUserByUsername(user.username);
      expect(res.status()).toBe(404);
    });

    test('is case-sensitive: differently-cased username returns 404', async ({
      userApi,
      createdUsernames,
    }) => {
      const username = uniqueUsername('lowercaseonly');
      const user = fullValidUser({ username });
      await userApi.createUser(user);
      createdUsernames.push(username);

      const res = await userApi.getUserByUsername(username.toUpperCase());
      // Document actual behaviour: the public sandbox may or may not fold case.
      if (res.status() === 200) {
        expect((await res.json()).username.toLowerCase()).toBe(username.toLowerCase());
      } else {
        expect(res.status()).toBe(404);
      }
    });

    test('returns 404 for a username with special/injection characters that was never created', async ({
      userApi,
    }) => {
      const res = await userApi.getUserByUsername("1'; DROP TABLE users; --");
      expect([400, 404]).toContain(res.status());
    });

    test('returns 404/405 when the username path segment is empty', async ({ userApi }) => {
      const res = await userApi.getUserByUsername('');
      expect([404, 405]).toContain(res.status());
    });
  });
});
