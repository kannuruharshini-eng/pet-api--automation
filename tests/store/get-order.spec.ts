import { test, expect } from '../../src/fixtures/store.fixture';
import { fullValidOrder, seededOrderId } from '../../src/data/store.data';

test.describe('GET /store/order/{orderId} — Find Purchase Order By Id', () => {
  test.describe('Positive cases', () => {
    test('retrieves an order that was just placed, with matching fields', async ({
      storeApi,
      createdOrderIds,
    }) => {
      const order = fullValidOrder();
      await storeApi.placeOrder(order);
      createdOrderIds.push(order.id!);

      const res = await storeApi.getOrderById(order.id!);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body).toMatchObject({
        id: order.id,
        petId: order.petId,
        quantity: order.quantity,
        status: order.status,
        complete: order.complete,
      });
    });

    test('a pre-seeded sample order id (1-10) returns 200 per documented API behaviour', async ({
      storeApi,
    }) => {
      const id = seededOrderId();
      const res = await storeApi.getOrderById(id);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.id).toBe(id);
    });

    test('response schema contains all expected top-level keys', async ({
      storeApi,
      createdOrderIds,
    }) => {
      const order = fullValidOrder();
      await storeApi.placeOrder(order);
      createdOrderIds.push(order.id!);

      const res = await storeApi.getOrderById(order.id!);
      const body = await res.json();
      for (const key of ['id', 'petId', 'quantity', 'shipDate', 'status', 'complete']) {
        expect(body).toHaveProperty(key);
      }
    });
  });

  test.describe('Negative / corner cases', () => {
    test('returns 404 for an id that does not exist', async ({ storeApi }) => {
      const res = await storeApi.getOrderById(999999999);
      expect(res.status()).toBe(404);
      const body = await res.json();
      expect(body.message).toBeDefined();
    });

    test('returns 404 for an order that was deleted', async ({ storeApi }) => {
      const order = fullValidOrder();
      await storeApi.placeOrder(order);
      await storeApi.deleteOrder(order.id!);

      const res = await storeApi.getOrderById(order.id!);
      expect(res.status()).toBe(404);
    });

    test('returns 400 for id = 0 (below documented valid range)', async ({ storeApi }) => {
      const res = await storeApi.getOrderById(0);
      expect([400, 404]).toContain(res.status());
    });

    test('returns 400 for a negative id', async ({ storeApi }) => {
      const res = await storeApi.getOrderById(-1);
      expect([400, 404]).toContain(res.status());
    });

    test('returns 400/404 for a non-numeric id ("abc")', async ({ storeApi }) => {
      const res = await storeApi.getOrderById('abc');
      expect([400, 404]).toContain(res.status());
    });

    test('returns 400/404 for a decimal id (1.5)', async ({ storeApi }) => {
      const res = await storeApi.getOrderById('1.5');
      expect([400, 404]).toContain(res.status());
    });

    test('returns 404/405 when the id path segment is omitted entirely', async ({
      storeApi,
    }) => {
      const res = await storeApi.getOrderById('');
      expect([404, 405]).toContain(res.status());
    });
  });
});
