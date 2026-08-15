import { test, expect } from '../../src/fixtures/pet.fixture';
import { fullValidPet, petWithNegativeId, petWithZeroId } from '../../src/data/pet.data';

test.describe('GET /pet/{petId} — Get Pet By Id', () => {
  test.describe('Positive cases', () => {
    test('retrieves a pet that was just created, with matching fields', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.getPetById(pet.id!);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body).toMatchObject({
        id: pet.id,
        name: pet.name,
        status: pet.status,
      });
      expect(body.photoUrls).toEqual(pet.photoUrls);
    });

    test('retrieves a pet created with id = 0', async ({ petApi, createdPetIds }) => {
      const pet = petWithZeroId();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.getPetById(0);
      expect(res.status()).toBe(200);
      expect((await res.json()).id).toBe(0);
    });

    test('retrieves a pet created with a negative id', async ({ petApi, createdPetIds }) => {
      const pet = petWithNegativeId();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.getPetById(pet.id!);
      expect(res.status()).toBe(200);
      expect((await res.json()).id).toBe(pet.id);
    });

    test('response schema contains all expected top-level keys', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.getPetById(pet.id!);
      const body = await res.json();
      for (const key of ['id', 'category', 'name', 'photoUrls', 'tags', 'status']) {
        expect(body).toHaveProperty(key);
      }
    });
  });

  test.describe('Negative / corner cases', () => {
    test('returns 404 for an id that does not exist', async ({ petApi }) => {
      // Extremely unlikely-to-exist id (far future timestamp-derived)
      const nonExistentId = 999999999;
      const res = await petApi.getPetById(nonExistentId);
      expect(res.status()).toBe(404);
      const body = await res.json();
      expect(body.message).toBeDefined();
    });

    test('returns 404 for a pet that was deleted', async ({ petApi }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      await petApi.deletePet(pet.id!);

      const res = await petApi.getPetById(pet.id!);
      expect(res.status()).toBe(404);
    });

    test('returns 400/404 for a non-numeric id ("abc")', async ({ petApi }) => {
      const res = await petApi.getPetById('abc');
      expect([400, 404]).toContain(res.status());
    });

    test('returns 400/404 for a decimal id (12.5)', async ({ petApi }) => {
      const res = await petApi.getPetById('12.5');
      expect([400, 404]).toContain(res.status());
    });

    test('returns 400/404 for an id with special characters', async ({ petApi }) => {
      const res = await petApi.getPetById('1;drop-table');
      expect([400, 404]).toContain(res.status());
    });

    test('returns 404 for an empty-string-like path (id omitted -> resolves to collection route)', async ({
      petApi,
    }) => {
      const res = await petApi.getPetById('');
      // Hitting /pet/ with no id typically 404s (no matching route) rather than 200
      expect([404, 405]).toContain(res.status());
    });

    test('returns 404 for an id far beyond any realistic stored value', async ({ petApi }) => {
      const res = await petApi.getPetById(Number.MAX_SAFE_INTEGER - 1);
      expect(res.status()).toBe(404);
    });
  });
});
