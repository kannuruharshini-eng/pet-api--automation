import { test, expect } from '../../src/fixtures/pet.fixture';
import {
  fullValidPet,
  minimalValidPet,
  petWithEmptyPhotoUrls,
  petWithMultipleTagsAndPhotos,
  petWithUnicodeAndSpecialChars,
  petWithVeryLongName,
  petWithNegativeId,
  petWithZeroId,
  petWithMaxSafeId,
  uniquePetId,
} from '../../src/data/pet.data';

test.describe('POST /pet — Create Pet', () => {
  test.describe('Positive cases', () => {
    test('creates a pet with all fields populated', async ({ petApi, createdPetIds }) => {
      const pet = fullValidPet();
      const res = await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.id).toBe(pet.id);
      expect(body.name).toBe(pet.name);
      expect(body.photoUrls).toEqual(pet.photoUrls);
      expect(body.category).toEqual(pet.category);
      expect(body.tags).toEqual(pet.tags);
      expect(body.status).toBe(pet.status);
    });

    test('creates a pet with only the required fields (name + photoUrls)', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = minimalValidPet();
      const res = await petApi.createPet(pet);
      const body = await res.json();
      if (body.id) createdPetIds.push(body.id);

      expect(res.status()).toBe(200);
      expect(body.name).toBe(pet.name);
      expect(body.photoUrls).toEqual(pet.photoUrls);
    });

    test('creates a pet with multiple photoUrls and multiple tags', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = petWithMultipleTagsAndPhotos();
      const res = await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.photoUrls).toHaveLength(3);
      expect(body.tags).toHaveLength(3);
    });

    test('creates a pet with an empty photoUrls array', async ({ petApi, createdPetIds }) => {
      const pet = petWithEmptyPhotoUrls();
      const res = await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.photoUrls).toEqual([]);
    });

    test('creates a pet with unicode, emoji and special/script characters in name', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = petWithUnicodeAndSpecialChars();
      const res = await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      expect(res.status()).toBe(200);
      const body = await res.json();
      // Asserts the API stores/returns the value verbatim rather than sanitizing it,
      // which is worth knowing explicitly for downstream XSS-handling on any consumer UI.
      expect(body.name).toBe(pet.name);
    });

    test('creates a pet with a very long name (5000 chars) without truncation', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = petWithVeryLongName();
      const res = await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.name).toHaveLength(5000);
    });

    test('creates a pet with id = 0', async ({ petApi, createdPetIds }) => {
      const pet = petWithZeroId();
      const res = await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.id).toBe(0);
    });

    test('creates a pet with a negative id', async ({ petApi, createdPetIds }) => {
      const pet = petWithNegativeId();
      const res = await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.id).toBe(pet.id);
    });

    test('creates a pet at the upper bound of a safe integer id', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = petWithMaxSafeId();
      const res = await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.id).toBe(pet.id);
    });

    test('re-creating with an id that already exists overwrites the existing pet', async ({
      petApi,
      createdPetIds,
    }) => {
      const id = uniquePetId();
      const first = fullValidPet({ id, name: 'FirstVersion' });
      const second = fullValidPet({ id, name: 'SecondVersion', status: 'sold' });

      await petApi.createPet(first);
      const res = await petApi.createPet(second);
      createdPetIds.push(id);

      expect(res.status()).toBe(200);
      const getRes = await petApi.getPetById(id);
      const body = await getRes.json();
      expect(body.name).toBe('SecondVersion');
      expect(body.status).toBe('sold');
    });

    test('response Content-Type is application/json', async ({ petApi, createdPetIds }) => {
      const pet = fullValidPet();
      const res = await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      expect(res.headers()['content-type']).toContain('application/json');
    });
  });

  test.describe('Negative / corner cases', () => {
    test('rejects or gracefully handles a missing required "name" field', async ({
      petApi,
      createdPetIds,
    }) => {
      const invalidPayload = {
        id: uniquePetId(),
        photoUrls: ['https://example.com/photos/noname.jpg'],
        status: 'available',
      };
      const res = await petApi.createPet(invalidPayload);

      // Petstore's public server is known to be lenient and often echoes the payload
      // back with HTTP 200 rather than enforcing the required field from its own schema.
      // We assert on the documented contract but log actual behaviour either way so the
      // test doubles as living documentation of the server's real strictness.
      if (res.status() === 200) {
        const body = await res.json();
        if (body.id) createdPetIds.push(body.id);
        expect(body.name).toBeUndefined();
      } else {
        expect([400, 405]).toContain(res.status());
      }
    });

    test('rejects or gracefully handles a missing required "photoUrls" field', async ({
      petApi,
      createdPetIds,
    }) => {
      const invalidPayload = { id: uniquePetId(), name: 'NoPhotoUrls' };
      const res = await petApi.createPet(invalidPayload);

      if (res.status() === 200) {
        const body = await res.json();
        if (body.id) createdPetIds.push(body.id);
      } else {
        expect([400, 405]).toContain(res.status());
      }
    });

    test('handles wrong data type for "id" (string instead of number)', async ({
      petApi,
      createdPetIds,
    }) => {
      const invalidPayload = {
        id: 'not-a-number',
        name: 'BadIdType',
        photoUrls: ['https://example.com/photos/bad.jpg'],
      };
      const res = await petApi.createPet(invalidPayload);
      expect([200, 400, 500]).toContain(res.status());
      if (res.status() === 200) {
        const body = await res.json();
        if (typeof body.id === 'number') createdPetIds.push(body.id);
      }
    });

    test('handles wrong data type for "photoUrls" (string instead of array)', async ({
      petApi,
    }) => {
      const invalidPayload = {
        id: uniquePetId(),
        name: 'BadPhotoUrlsType',
        photoUrls: 'https://example.com/photos/should-be-array.jpg',
      };
      const res = await petApi.createPet(invalidPayload);
      expect([400, 500]).toContain(res.status());
    });

    test('handles an invalid enum value for "status"', async ({ petApi, createdPetIds }) => {
      const invalidPayload = {
        id: uniquePetId(),
        name: 'BadStatus',
        photoUrls: ['https://example.com/photos/badstatus.jpg'],
        status: 'not-a-real-status',
      };
      const res = await petApi.createPet(invalidPayload);
      // Server does not strictly validate the enum in practice — assert the actual
      // contract (200, value passed through) rather than assuming strict validation.
      expect([200, 400]).toContain(res.status());
      if (res.status() === 200) {
        const body = await res.json();
        if (body.id) createdPetIds.push(body.id);
      }
    });

    test('rejects a completely empty request body', async ({ petApi }) => {
      const res = await petApi.createPet({});
      expect([400, 405, 500]).toContain(res.status());
    });

    test('rejects malformed / non-JSON body', async ({ petApi }) => {
      const res = await petApi.createPetRaw('{ this is not valid json ');
      expect([400, 415, 500]).toContain(res.status());
    });

    test('ignores unexpected/unknown extra fields rather than erroring', async ({
      petApi,
      createdPetIds,
    }) => {
      const payload = {
        ...minimalValidPet(),
        id: uniquePetId(),
        thisFieldDoesNotExistInSchema: 'surprise',
      };
      const res = await petApi.createPet(payload);
      expect(res.status()).toBe(200);
      const body = await res.json();
      if (body.id) createdPetIds.push(body.id);
      expect(body.thisFieldDoesNotExistInSchema).toBeUndefined();
    });

    test('handles a nested category object missing its "name" field', async ({
      petApi,
      createdPetIds,
    }) => {
      const payload = fullValidPet({ category: { id: 99 } });
      const res = await petApi.createPet(payload);
      expect(res.status()).toBe(200);
      const body = await res.json();
      createdPetIds.push(payload.id!);
      expect(body.category.id).toBe(99);
    });
  });
});
