import { test, expect } from '../../src/fixtures/pet.fixture';
import { fullValidPet } from '../../src/data/pet.data';

test.describe('DELETE /pet/{petId} — Delete Pet', () => {
  test.describe('Positive cases', () => {
    test('deletes an existing pet and it is no longer retrievable', async ({ petApi }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);

      const delRes = await petApi.deletePet(pet.id!);
      expect(delRes.status()).toBe(200);
      const delBody = await delRes.json();
      expect(String(delBody.message)).toBe(String(pet.id));

      const getRes = await petApi.getPetById(pet.id!);
      expect(getRes.status()).toBe(404);
    });

    test('delete accepts an optional api_key header without failing', async ({ petApi }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);

      const res = await petApi.deletePet(pet.id!, 'special-key');
      expect(res.status()).toBe(200);
    });
  });

  test.describe('Negative / corner cases', () => {
    test('deleting a non-existent pet id returns 404', async ({ petApi }) => {
      const res = await petApi.deletePet(999999999);
      expect(res.status()).toBe(404);
    });

    test('deleting the same pet twice: second call returns 404 (idempotency check)', async ({
      petApi,
    }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);

      const first = await petApi.deletePet(pet.id!);
      expect(first.status()).toBe(200);

      const second = await petApi.deletePet(pet.id!);
      expect(second.status()).toBe(404);
    });

    test('deleting with a non-numeric id returns 400/404', async ({ petApi }) => {
      const res = await petApi.deletePet('abc');
      expect([400, 404]).toContain(res.status());
    });

    test('deleting with a negative id that was never created returns 404', async ({
      petApi,
    }) => {
      const res = await petApi.deletePet(-999999999);
      expect(res.status()).toBe(404);
    });

    test('deleted pet id can be re-created afterwards (id is not permanently reserved)', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      await petApi.deletePet(pet.id!);

      const recreateRes = await petApi.createPet({ ...pet, name: 'Reincarnated' });
      createdPetIds.push(pet.id!);
      expect(recreateRes.status()).toBe(200);
      const body = await recreateRes.json();
      expect(body.name).toBe('Reincarnated');
    });
  });
});
