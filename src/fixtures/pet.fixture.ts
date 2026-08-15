import { test as base } from '@playwright/test';
import { PetApi } from '../api/pet.api';

type PetFixtures = {
  petApi: PetApi;
  /** Push any id you create onto this array — it is auto-deleted in afterEach. */
  createdPetIds: number[];
};

export const test = base.extend<PetFixtures>({
  petApi: async ({ request }, use) => {
    await use(new PetApi(request));
  },

  // eslint-disable-next-line no-empty-pattern
  createdPetIds: async ({}, use) => {
    const ids: number[] = [];
    await use(ids);
  },
});

// Cleanup runs after every test that pulls in `petApi` + `createdPetIds`,
// keeping the shared public sandbox tidy and preventing id collisions across runs.
test.afterEach(async ({ petApi, createdPetIds }) => {
  for (const id of createdPetIds) {
    try {
      await petApi.deletePet(id);
    } catch {
      // best-effort cleanup — ignore failures (pet may already be gone)
    }
  }
});

export { expect } from '@playwright/test';
