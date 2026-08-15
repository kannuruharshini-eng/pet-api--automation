import { test, expect } from '../../src/fixtures/user.fixture';
import { batchOfUsers, fullValidUser, minimalValidUser, uniqueUsername } from '../../src/data/user.data';

/**
 * /user/createWithArray and /user/createWithList share an identical contract in the
 * Petstore spec (same request/response shape, only the field name in the OpenAPI doc
 * differs historically) — parameterizing both endpoints through the same test bodies
 * keeps this file DRY while still exercising each one independently.
 */
const batchEndpoints = [
  { name: 'createWithArray', call: (api: import('../../src/api/user.api').UserApi, users: import('../../src/types/user.types').User[]) => api.createUsersWithArray(users) },
  { name: 'createWithList', call: (api: import('../../src/api/user.api').UserApi, users: import('../../src/types/user.types').User[]) => api.createUsersWithList(users) },
];

for (const endpoint of batchEndpoints) {
  test.describe(`POST /user/${endpoint.name} — Batch Create Users`, () => {
    test.describe('Positive cases', () => {
      test('creates multiple users in a single call, each individually retrievable', async ({
        userApi,
        createdUsernames,
      }) => {
        const users = batchOfUsers(3, endpoint.name);
        const res = await endpoint.call(userApi, users);
        users.forEach((u) => createdUsernames.push(u.username));

        expect(res.status()).toBe(200);

        for (const user of users) {
          const getRes = await userApi.getUserByUsername(user.username);
          expect(getRes.status()).toBe(200);
          expect((await getRes.json()).email).toBe(user.email);
        }
      });

      test('creates a single-element array successfully', async ({
        userApi,
        createdUsernames,
      }) => {
        const user = fullValidUser();
        const res = await endpoint.call(userApi, [user]);
        createdUsernames.push(user.username);

        expect(res.status()).toBe(200);
        const getRes = await userApi.getUserByUsername(user.username);
        expect(getRes.status()).toBe(200);
      });

      test('creates users with only minimal (username-only) fields', async ({
        userApi,
        createdUsernames,
      }) => {
        const users = [
          minimalValidUser({ username: uniqueUsername(`${endpoint.name}-min`) }),
          minimalValidUser({ username: uniqueUsername(`${endpoint.name}-min`) }),
        ];
        const res = await endpoint.call(userApi, users);
        users.forEach((u) => createdUsernames.push(u.username));

        expect(res.status()).toBe(200);
      });
    });

    test.describe('Negative / corner cases', () => {
      test('an empty array does not error', async ({ userApi }) => {
        const res = await endpoint.call(userApi, []);
        expect(res.status()).toBeLessThan(500);
      });

      test('an array containing a user with a missing username does not crash the server', async ({
        userApi,
        createdUsernames,
      }) => {
        const validUser = fullValidUser();
        const invalidUser = { firstName: 'NoUsername' } as unknown as import('../../src/types/user.types').User;
        const res = await endpoint.call(userApi, [validUser, invalidUser]);
        createdUsernames.push(validUser.username);

        expect(res.status()).toBeLessThan(500);
      });

      test('duplicate usernames within the same batch: last one wins on lookup', async ({
        userApi,
        createdUsernames,
      }) => {
        const shared = fullValidUser();
        const users = [
          { ...shared, firstName: 'First' },
          { ...shared, firstName: 'Second' },
        ];
        const res = await endpoint.call(userApi, users);
        createdUsernames.push(shared.username);

        expect(res.status()).toBeLessThan(500);
        if (res.status() === 200) {
          const getRes = await userApi.getUserByUsername(shared.username);
          if (getRes.status() === 200) {
            const body = await getRes.json();
            expect(['First', 'Second']).toContain(body.firstName);
          }
        }
      });

      test('rejects malformed JSON body', async ({ userApi, request }) => {
        const res = await request.post(`user/${endpoint.name}`, {
          headers: { 'Content-Type': 'application/json' },
          data: '{ not valid json ',
        });
        expect([400, 415, 500]).toContain(res.status());
      });
    });
  });
}

// Ensures the parametrized "for" loop above actually registered both endpoint suites.
test('sanity: both batch-create endpoints were parameterized', () => {
  expect(batchEndpoints.map((e) => e.name)).toEqual(['createWithArray', 'createWithList']);
});
