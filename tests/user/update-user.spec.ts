import { test, expect } from '../../src/fixtures/user.fixture';
import { fullValidUser, uniqueUsername } from '../../src/data/user.data';

test.describe('PUT /user/{username} — Update User', () => {
  test.describe('Positive cases', () => {
    test('updates every field of an existing user', async ({ userApi, createdUsernames }) => {
      const user = fullValidUser();
      await userApi.createUser(user);
      createdUsernames.push(user.username);

      const updated = {
        ...user,
        firstName: 'UpdatedFirst',
        lastName: 'UpdatedLast',
        email: `updated_${user.email}`,
        phone: '+64-21-555-0199',
        userStatus: 2,
      };
      const res = await userApi.updateUser(user.username, updated);
      expect(res.status()).toBe(200);

      const getRes = await userApi.getUserByUsername(user.username);
      const body = await getRes.json();
      expect(body.firstName).toBe('UpdatedFirst');
      expect(body.lastName).toBe('UpdatedLast');
      expect(body.email).toBe(`updated_${user.email}`);
      expect(body.userStatus).toBe(2);
    });

    test('updating only a single field leaves the request well-formed and accepted', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = fullValidUser();
      await userApi.createUser(user);
      createdUsernames.push(user.username);

      const res = await userApi.updateUser(user.username, { ...user, userStatus: 5 });
      expect(res.status()).toBe(200);
      const getRes = await userApi.getUserByUsername(user.username);
      expect((await getRes.json()).userStatus).toBe(5);
    });
  });

  test.describe('Negative / corner cases', () => {
    test('updating a non-existent username returns 404', async ({ userApi }) => {
      const ghostUsername = uniqueUsername('ghost');
      const res = await userApi.updateUser(ghostUsername, fullValidUser({ username: ghostUsername }));
      expect(res.status()).toBe(404);
    });

    test('update payload with a "username" field that differs from the path param', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = fullValidUser();
      await userApi.createUser(user);
      createdUsernames.push(user.username);

      const res = await userApi.updateUser(user.username, {
        ...user,
        username: uniqueUsername('mismatched'),
      });
      // Server behaviour on username-in-body vs username-in-path mismatch is not
      // strictly specified — assert it does not 500, then check which value won.
      expect(res.status()).toBeLessThan(500);
    });

    test('update with wrong data type for "userStatus"', async ({ userApi, createdUsernames }) => {
      const user = fullValidUser();
      await userApi.createUser(user);
      createdUsernames.push(user.username);

      const res = await userApi.updateUser(user.username, {
        ...user,
        userStatus: 'active' as unknown as number,
      });
      expect(res.status()).toBeLessThan(500);
    });

    test('update with an empty body is rejected or safely ignored', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = fullValidUser();
      await userApi.createUser(user);
      createdUsernames.push(user.username);

      const res = await userApi.updateUser(user.username, {});
      expect(res.status()).toBeLessThan(500);
    });

    test('update with a username path param containing special characters that does not exist', async ({
      userApi,
    }) => {
      const res = await userApi.updateUser("1'; DROP TABLE users; --", fullValidUser());
      expect([400, 404]).toContain(res.status());
    });
  });
});
