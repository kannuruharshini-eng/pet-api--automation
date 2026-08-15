import { test, expect } from '../../src/fixtures/pet.fixture';
import { fullValidPet, uniquePetId } from '../../src/data/pet.data';

test.describe('PUT /pet — Update Pet', () => {
  test.describe('Positive cases', () => {
    test('updates every field of an existing pet', async ({ petApi, createdPetIds }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const updated = {
        ...pet,
        name: 'UpdatedName',
        status: 'sold' as const,
        category: { id: 2, name: 'Cats' },
      };
      const res = await petApi.updatePet(updated);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.name).toBe('UpdatedName');
      expect(body.status).toBe('sold');
      expect(body.category).toEqual({ id: 2, name: 'Cats' });

      const getRes = await petApi.getPetById(pet.id!);
      expect((await getRes.json()).name).toBe('UpdatedName');
    });

    test('partial-looking update (omitting optional fields) does not error', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.updatePet({
        id: pet.id,
        name: pet.name,
        photoUrls: pet.photoUrls,
        status: 'pending',
      });
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.status).toBe('pending');
    });

    test('changing only the status field persists correctly', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet({ status: 'available' });
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      await petApi.updatePet({ ...pet, status: 'pending' });
      const res = await petApi.getPetById(pet.id!);
      expect((await res.json()).status).toBe('pending');
    });
  });

  test.describe('Negative / corner cases', () => {
    test('updating a non-existent pet id returns 404', async ({ petApi }) => {
      const ghost = fullValidPet({ id: 999999999 });
      const res = await petApi.updatePet(ghost);
      expect(res.status()).toBe(404);
      const body = await res.json();
      expect(body.message).toBeDefined();
    });

    test('update payload missing the "id" field is rejected or treated as create', async ({
      petApi,
      createdPetIds,
    }) => {
      const payload = {
        name: 'NoIdOnUpdate',
        photoUrls: ['https://example.com/photos/noid.jpg'],
      };
      const res = await petApi.updatePet(payload);
      // Server behaviour varies: some deployments 405, some create a new record with id 0/null.
      expect([200, 404, 405]).toContain(res.status());
      if (res.status() === 200) {
        const body = await res.json();
        if (body.id) createdPetIds.push(body.id);
      }
    });

    test('update with wrong data type for "id" is rejected', async ({ petApi }) => {
      const payload = {
        id: 'not-a-number',
        name: 'BadType',
        photoUrls: ['https://example.com/photos/badtype.jpg'],
      };
      const res = await petApi.updatePet(payload);
      expect([400, 404, 500]).toContain(res.status());
    });

    test('update with an invalid status enum value', async ({ petApi, createdPetIds }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.updatePet({ ...pet, status: 'not-a-real-status' });
      expect([200, 400]).toContain(res.status());
    });

    test('update with empty body is rejected', async ({ petApi }) => {
      const res = await petApi.updatePet({});
      expect([400, 404, 405]).toContain(res.status());
    });

    test('concurrent updates: last write wins, no partial/corrupted state', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const [res1, res2] = await Promise.all([
        petApi.updatePet({ ...pet, name: 'WriterA' }),
        petApi.updatePet({ ...pet, name: 'WriterB' }),
      ]);
      expect(res1.status()).toBe(200);
      expect(res2.status()).toBe(200);

      const finalRes = await petApi.getPetById(pet.id!);
      const finalBody = await finalRes.json();
      expect(['WriterA', 'WriterB']).toContain(finalBody.name);
    });

    test('updating with a completely different, never-created id acts like create returning that id', async ({
      petApi,
      createdPetIds,
    }) => {
      const freshId = uniquePetId();
      const res = await petApi.updatePet(fullValidPet({ id: freshId, name: 'ViaUpdate' }));
      // Petstore's PUT often upserts on the public sandbox instead of strictly requiring
      // a pre-existing record — document actual behaviour rather than assume RFC-strict semantics.
      if (res.status() === 200) {
        createdPetIds.push(freshId);
        const body = await res.json();
        expect(body.name).toBe('ViaUpdate');
      } else {
        expect(res.status()).toBe(404);
      }
    });
  });
});
