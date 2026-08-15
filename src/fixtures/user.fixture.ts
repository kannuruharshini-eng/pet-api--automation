import { test as base } from '@playwright/test';
import { UserApi } from '../api/user.api';

type UserFixtures = {
  userApi: UserApi;
  /** Push any username you create onto this array — it is auto-deleted in afterEach. */
  createdUsernames: string[];
};

export const test = base.extend<UserFixtures>({
  userApi: async ({ request }, use) => {
    await use(new UserApi(request));
  },

  // eslint-disable-next-line no-empty-pattern
  createdUsernames: async ({}, use) => {
    const usernames: string[] = [];
    await use(usernames);
  },
});

// Cleanup runs after every test that pulls in `userApi` + `createdUsernames`,
// keeping the shared public sandbox tidy and preventing username collisions across runs.
test.afterEach(async ({ userApi, createdUsernames }) => {
  for (const username of createdUsernames) {
    try {
      await userApi.deleteUser(username);
    } catch {
      // best-effort cleanup — ignore failures (user may already be gone)
    }
  }
});

export { expect } from '@playwright/test';
