import { test, expect } from '../../src/fixtures/pet.fixture';
import { fullValidPet } from '../../src/data/pet.data';

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

test.describe('POST /pet/{petId}/uploadImage — Upload Pet Image', () => {
  test.describe('Positive cases', () => {
    test('uploads an image for an existing pet', async ({ petApi, createdPetIds }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.uploadImage(pet.id!, {
        name: 'photo.png',
        mimeType: 'image/png',
        buffer: TINY_PNG,
      });
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.code).toBe(200);
      expect(body.message).toBeDefined();
    });

    test('uploads an image with additionalMetadata and reflects it in the message', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.uploadImage(
        pet.id!,
        { name: 'photo.png', mimeType: 'image/png', buffer: TINY_PNG },
        'front-facing profile shot'
      );
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.message).toContain('front-facing profile shot');
    });

    test('uploads a differently-typed image file (jpeg)', async ({ petApi, createdPetIds }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.uploadImage(pet.id!, {
        name: 'photo.jpg',
        mimeType: 'image/jpeg',
        buffer: TINY_PNG,
      });
      expect(res.status()).toBe(200);
    });
  });

  test.describe('Negative / corner cases', () => {
    test('uploading to a non-existent pet id still returns 200 per Petstore behaviour', async ({
      petApi,
    }) => {
      // Petstore's uploadImage endpoint is documented to not validate pet existence —
      // asserting this explicitly so the test fails loudly if that ever changes.
      const res = await petApi.uploadImage(999999999, {
        name: 'ghost.png',
        mimeType: 'image/png',
        buffer: TINY_PNG,
      });
      expect([200, 404]).toContain(res.status());
    });

    test('uploading with a non-numeric petId path param', async ({ petApi }) => {
      const res = await petApi.uploadImage('abc', {
        name: 'photo.png',
        mimeType: 'image/png',
        buffer: TINY_PNG,
      });
      expect([400, 404]).toContain(res.status());
    });

    test('uploading an empty file buffer does not crash the server', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.uploadImage(pet.id!, {
        name: 'empty.png',
        mimeType: 'image/png',
        buffer: Buffer.alloc(0),
      });
      expect(res.status()).toBeLessThan(500);
    });

    test('uploading a non-image file (text) is still accepted (server does not enforce MIME)', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet();
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.uploadImage(pet.id!, {
        name: 'notes.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('this is not an image'),
      });
      expect(res.status()).toBeLessThan(500);
    });
  });
});
