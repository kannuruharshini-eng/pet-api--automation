import { test, expect } from '../../src/fixtures/user.fixture';
import { fullValidUser, uniqueUsername } from '../../src/data/user.data';

test.describe('DELETE /user/{username} — Delete User', () => {
  test.describe('Positive cases', () => {
    test('deletes an existing user and it is no longer retrievable', async ({ userApi }) => {
      const user = fullValidUser();
      await userApi.createUser(user);

      const delRes = await userApi.deleteUser(user.username);
      expect(delRes.status()).toBe(200);
      const delBody = await delRes.json();
      expect(delBody.message).toBe(user.username);

      const getRes = await userApi.getUserByUsername(user.username);
      expect(getRes.status()).toBe(404);
    });
  });

  test.describe('Negative / corner cases', () => {
    test('deleting a non-existent username returns 404', async ({ userApi }) => {
      const res = await userApi.deleteUser(uniqueUsername('nonexistent'));
      expect(res.status()).toBe(404);
      const body = await res.json();
      expect(body.message).toBeDefined();
    });

    test('deleting the same user twice: second call returns 404 (idempotency check)', async ({
      userApi,
    }) => {
      const user = fullValidUser();
      await userApi.createUser(user);

      const first = await userApi.deleteUser(user.username);
      expect(first.status()).toBe(200);

      const second = await userApi.deleteUser(user.username);
      expect(second.status()).toBe(404);
    });

    test('deleting with a username containing special/injection characters that was never created', async ({
      userApi,
    }) => {
      const res = await userApi.deleteUser("1'; DROP TABLE users; --");
      expect([400, 404]).toContain(res.status());
    });

    test('deleted username can be re-created afterwards (not permanently reserved)', async ({
      userApi,
      createdUsernames,
    }) => {
      const user = fullValidUser();
      await userApi.createUser(user);
      await userApi.deleteUser(user.username);

      const recreateRes = await userApi.createUser({ ...user, firstName: 'Reincarnated' });
      createdUsernames.push(user.username);
      expect(recreateRes.status()).toBe(200);

      const getRes = await userApi.getUserByUsername(user.username);
      expect((await getRes.json()).firstName).toBe('Reincarnated');
    });
  });
});
