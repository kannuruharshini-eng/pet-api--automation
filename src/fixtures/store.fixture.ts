import { test as base } from '@playwright/test';
import { StoreApi } from '../api/store.api';

type StoreFixtures = {
  storeApi: StoreApi;
  /** Push any order id you create onto this array — it is auto-deleted in afterEach. */
  createdOrderIds: number[];
};

export const test = base.extend<StoreFixtures>({
  storeApi: async ({ request }, use) => {
    await use(new StoreApi(request));
  },

  // eslint-disable-next-line no-empty-pattern
  createdOrderIds: async ({}, use) => {
    const ids: number[] = [];
    await use(ids);
  },
});

// Cleanup runs after every test that pulls in `storeApi` + `createdOrderIds`.
// Skips ids 1-10 since those are Petstore's pre-seeded sample orders, not ours to delete.
test.afterEach(async ({ storeApi, createdOrderIds }) => {
  for (const id of createdOrderIds) {
    if (id >= 1 && id <= 10) continue;
    try {
      await storeApi.deleteOrder(id);
    } catch {
      // best-effort cleanup — ignore failures (order may already be gone)
    }
  }
});

export { expect } from '@playwright/test';
