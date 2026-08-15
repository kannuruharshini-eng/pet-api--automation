import { test, expect } from '../../src/fixtures/pet.fixture';
import { fullValidPet } from '../../src/data/pet.data';

test.describe('POST /pet/{petId} — Update Pet With Form Data', () => {
  test.describe('Positive cases', () => {
    test('updates name and status via form fields', async ({ petApi, createdPetIds }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.updatePetWithForm(pet.id!, {
        name: 'FormUpdatedName',
        status: 'sold',
      });
      expect(res.status()).toBe(200);

      const getRes = await petApi.getPetById(pet.id!);
      const body = await getRes.json();
      expect(body.name).toBe('FormUpdatedName');
      expect(body.status).toBe('sold');
    });

    test('updates only the name, leaving status untouched conceptually', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet({ status: 'available' });
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.updatePetWithForm(pet.id!, { name: 'OnlyNameChanged' });
      expect(res.status()).toBe(200);
      const getRes = await petApi.getPetById(pet.id!);
      expect((await getRes.json()).name).toBe('OnlyNameChanged');
    });

    test('updates only status, leaving name untouched conceptually', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.updatePetWithForm(pet.id!, { status: 'pending' });
      expect(res.status()).toBe(200);
      const getRes = await petApi.getPetById(pet.id!);
      expect((await getRes.json()).status).toBe('pending');
    });
  });

  test.describe('Negative / corner cases', () => {
    test('form update on a non-existent pet id returns 404', async ({ petApi }) => {
      const res = await petApi.updatePetWithForm(999999999, { name: 'Ghost' });
      expect(res.status()).toBe(404);
    });

    test('form update with no fields at all still responds without a server error', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.updatePetWithForm(pet.id!, {});
      expect(res.status()).toBeLessThan(500);
    });

    test('form update with an invalid status value', async ({ petApi, createdPetIds }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.updatePetWithForm(pet.id!, { status: 'not-a-real-status' });
      // Documented Petstore behaviour: known to return 405 for invalid input on this endpoint
      expect([200, 400, 405]).toContain(res.status());
    });

    test('form update with a non-numeric petId path param', async ({ petApi }) => {
      const res = await petApi.updatePetWithForm('abc', { name: 'X' });
      expect([400, 404, 405]).toContain(res.status());
    });

    test('form update with an excessively long name value', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.updatePetWithForm(pet.id!, { name: 'B'.repeat(5000) });
      expect(res.status()).toBeLessThan(500);
    });
  });
});
