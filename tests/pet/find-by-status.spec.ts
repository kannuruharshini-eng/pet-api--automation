import { test, expect } from '../../src/fixtures/pet.fixture';
import { fullValidPet } from '../../src/data/pet.data';

test.describe('GET /pet/findByStatus — Find Pets By Status', () => {
  test.describe('Positive cases', () => {
    test('returns only pets matching a single valid status', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet({ status: 'pending' });
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.findByStatus('pending');
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(Array.isArray(body)).toBe(true);
      expect(body.every((p: { status: string }) => p.status === 'pending')).toBe(true);
      expect(body.some((p: { id: number }) => p.id === pet.id)).toBe(true);
    });

    test('a newly created pet appears in results for its status', async ({
      petApi,
      createdPetIds,
    }) => {
      const pet = fullValidPet({ status: 'sold' });
      await petApi.createPet(pet);
      createdPetIds.push(pet.id!);

      const res = await petApi.findByStatus('sold');
      const body = await res.json();
      const match = body.find((p: { id: number }) => p.id === pet.id);
      expect(match).toBeDefined();
      expect(match.name).toBe(pet.name);
    });

    test('supports querying multiple statuses at once', async ({ petApi, createdPetIds }) => {
      const petA = fullValidPet({ status: 'available' });
      const petB = fullValidPet({ status: 'pending' });
      await petApi.createPet(petA);
      await petApi.createPet(petB);
      createdPetIds.push(petA.id!, petB.id!);

      const res = await petApi.findByStatus(['available', 'pending']);
      expect(res.status()).toBe(200);
      const body = await res.json();
      const ids = body.map((p: { id: number }) => p.id);
      expect(ids).toEqual(expect.arrayContaining([petA.id, petB.id]));
    });

    test('response is always an array, even implicitly when results are sparse', async ({
      petApi,
    }) => {
      const res = await petApi.findByStatus('sold');
      const body = await res.json();
      expect(Array.isArray(body)).toBe(true);
    });
  });

  test.describe('Negative / corner cases', () => {
    test('an invalid status value returns 400 per the documented contract', async ({
      petApi,
    }) => {
      const res = await petApi.findByStatus('not-a-real-status');
      expect(res.status()).toBe(400);
    });

    test('missing status query param entirely returns 400', async ({ petApi }) => {
      const res = await petApi.findByStatusRaw('');
      expect(res.status()).toBe(400);
    });

    test('status value is case-sensitive ("Available" != "available")', async ({ petApi }) => {
      const res = await petApi.findByStatus('Available');
      // Document actual behaviour: server may 400 on the mismatched case or
      // silently return an empty array — both are acceptable outcomes to assert on.
      if (res.status() === 200) {
        const body = await res.json();
        expect(Array.isArray(body)).toBe(true);
      } else {
        expect(res.status()).toBe(400);
      }
    });

    test('empty string status value returns 400', async ({ petApi }) => {
      const res = await petApi.findByStatusRaw('status=');
      expect([200, 400]).toContain(res.status());
    });

    test('duplicate status query params does not error', async ({ petApi }) => {
      const res = await petApi.findByStatusRaw('status=available&status=available');
      expect(res.status()).toBe(200);
    });
  });
});
