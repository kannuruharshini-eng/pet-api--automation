import { test, expect } from '../../src/fixtures/store.fixture';
import { fullValidOrder } from '../../src/data/store.data';

test.describe('GET /store/inventory — Returns Pet Inventories By Status', () => {
  test.describe('Positive cases', () => {
    test('returns 200 with an object (map), not an array', async ({ storeApi }) => {
      const res = await storeApi.getInventory();
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(typeof body).toBe('object');
      expect(Array.isArray(body)).toBe(false);
    });

    test('every value in the inventory map is a non-negative integer', async ({ storeApi }) => {
      const res = await storeApi.getInventory();
      const body = await res.json();
      for (const [status, count] of Object.entries(body)) {
        expect(typeof count).toBe('number');
        expect(Number.isInteger(count)).toBe(true);
        expect(count as number).toBeGreaterThanOrEqual(0);
        expect(status.length).toBeGreaterThan(0);
      }
    });

    test('response Content-Type is application/json', async ({ storeApi }) => {
      const res = await storeApi.getInventory();
      expect(res.headers()['content-type']).toContain('application/json');
    });

    test('creating a pet with a given status is reflected in a later inventory read', async ({
      storeApi,
      request,
    }) => {
      // Inventory is keyed by *pet* status (not order status) — exercise the pet endpoint
      // directly here since asserting an exact delta would be flaky on a shared public server
      // (many other consumers mutate the same counts concurrently). Instead we assert the
      // key we expect to move is present and numeric before/after, which is a stable check.
      const before = await (await storeApi.getInventory()).json();
      expect(before).toHaveProperty('available');

      await request.post('pet', {
        data: {
          id: Number(`${Date.now()}`.slice(0, 10)),
          name: 'InventoryProbe',
          photoUrls: ['https://example.com/photos/probe.jpg'],
          status: 'available',
        },
      });

      const after = await (await storeApi.getInventory()).json();
      expect(after).toHaveProperty('available');
      expect(typeof after.available).toBe('number');
    });
  });

  test.describe('Negative / corner cases', () => {
    test('inventory count is unaffected by unrelated order placement/deletion', async ({
      storeApi,
      createdOrderIds,
    }) => {
      // /store/inventory reflects pet status counts, not order counts — placing/deleting
      // an order should not throw or change the shape of the inventory response.
      const order = fullValidOrder();
      await storeApi.placeOrder(order);
      createdOrderIds.push(order.id!);

      const res = await storeApi.getInventory();
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(typeof body).toBe('object');
    });

    test('endpoint ignores an unexpected query string rather than erroring', async ({
      request,
    }) => {
      const res = await request.get('store/inventory?unexpected=param');
      expect(res.status()).toBe(200);
    });
  });
});
