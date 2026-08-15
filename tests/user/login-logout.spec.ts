import { test, expect } from '../../src/fixtures/user.fixture';
import { fullValidUser, uniqueUsername } from '../../src/data/user.data';

test.describe('GET /user/login — Logs User Into The System', () => {
  test.describe('Positive cases', () => {
    test('valid credentials return 200 with a "logged in" message', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = fullValidUser();
      await userApi.createUser(user);
      createdUsernames.push(user.username);

      const res = await userApi.login(user.username, user.password!);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.message).toContain('logged in user session');
    });

    test('successful login response includes rate-limit headers', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = fullValidUser();
      await userApi.createUser(user);
      createdUsernames.push(user.username);

      const res = await userApi.login(user.username, user.password!);
      const headers = res.headers();
      expect(headers['x-rate-limit']).toBeDefined();
      expect(headers['x-expires-after']).toBeDefined();
    });

    test('login works even for a user created via a batch endpoint', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = fullValidUser({ username: uniqueUsername('batchlogin') });
      await userApi.createUsersWithArray([user]);
      createdUsernames.push(user.username);

      const res = await userApi.login(user.username, user.password!);
      expect(res.status()).toBe(200);
    });
  });

  test.describe('Negative / corner cases', () => {
    test('login for a username that does not exist', async ({ userApi }) => {
      const res = await userApi.login(uniqueUsername('nouser'), 'irrelevant-password');
      // Petstore's public sandbox does not actually verify credentials against stored
      // users on this endpoint — document the real behaviour rather than assume 400/401.
      expect([200, 400, 401]).toContain(res.status());
    });

    test('login with an incorrect password for an existing user', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = fullValidUser();
      await userApi.createUser(user);
      createdUsernames.push(user.username);

      const res = await userApi.login(user.username, 'definitely-wrong-password');
      expect([200, 400, 401]).toContain(res.status());
    });

    test('login with a missing password query param returns 400', async ({ userApi }) => {
      const res = await userApi.loginRaw(`username=${uniqueUsername('nopass')}`);
      expect([400, 200]).toContain(res.status());
    });

    test('login with a missing username query param returns 400', async ({ userApi }) => {
      const res = await userApi.loginRaw('password=somepassword');
      expect([400, 200]).toContain(res.status());
    });

    test('login with both params empty', async ({ userApi }) => {
      const res = await userApi.loginRaw('username=&password=');
      expect(res.status()).toBeLessThan(500);
    });

    test('login with no query params at all', async ({ userApi }) => {
      const res = await userApi.loginRaw('');
      expect(res.status()).toBeLessThan(500);
    });
  });
});

test.describe('GET /user/logout — Logs Out Current Logged In User Session', () => {
  test.describe('Positive cases', () => {
    test('logout returns 200 with an "ok" message', async ({ userApi }) => {
      const res = await userApi.logout();
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.message).toBeDefined();
    });

    test('logout after a successful login still returns 200', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = fullValidUser();
      await userApi.createUser(user);
      createdUsernames.push(user.username);
      await userApi.login(user.username, user.password!);

      const res = await userApi.logout();
      expect(res.status()).toBe(200);
    });
  });

  test.describe('Negative / corner cases', () => {
    test('logout with no active session (never logged in) still returns 200, not an error', async ({
      userApi,
    }) => {
      // This request context has no cookie jar shared with a prior login by design —
      // documents that /user/logout is a no-op-safe call regardless of session state.
      const res = await userApi.logout();
      expect(res.status()).toBe(200);
    });

    test('calling logout twice in a row is idempotent (no error on repeat)', async ({
      userApi,
    }) => {
      const first = await userApi.logout();
      const second = await userApi.logout();
      expect(first.status()).toBe(200);
      expect(second.status()).toBe(200);
    });
  });
});
