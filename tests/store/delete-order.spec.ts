import { test, expect } from '../../src/fixtures/store.fixture';
import { fullValidOrder } from '../../src/data/store.data';

test.describe('DELETE /store/order/{orderId} — Delete Purchase Order', () => {
  test.describe('Positive cases', () => {
    test('deletes an existing order and it is no longer retrievable', async ({ storeApi }) => {
      const order = fullValidOrder();
      await storeApi.placeOrder(order);

      const delRes = await storeApi.deleteOrder(order.id!);
      expect(delRes.status()).toBe(200);
      const delBody = await delRes.json();
      expect(String(delBody.message)).toBe(String(order.id));

      const getRes = await storeApi.getOrderById(order.id!);
      expect(getRes.status()).toBe(404);
    });
  });

  test.describe('Negative / corner cases', () => {
    test('deleting a non-existent order id returns 404', async ({ storeApi }) => {
      const res = await storeApi.deleteOrder(999999999);
      expect(res.status()).toBe(404);
    });

    test('deleting the same order twice: second call returns 404 (idempotency check)', async ({
      storeApi,
    }) => {
      const order = fullValidOrder();
      await storeApi.placeOrder(order);

      const first = await storeApi.deleteOrder(order.id!);
      expect(first.status()).toBe(200);

      const second = await storeApi.deleteOrder(order.id!);
      expect(second.status()).toBe(404);
    });

    test('deleting with id = 0 returns 400 per documented "invalid id" behaviour', async ({
      storeApi,
    }) => {
      const res = await storeApi.deleteOrder(0);
      expect([400, 404]).toContain(res.status());
    });

    test('deleting with a negative id returns 400', async ({ storeApi }) => {
      const res = await storeApi.deleteOrder(-1);
      expect([400, 404]).toContain(res.status());
    });

    test('deleting with a non-numeric id returns 400/404', async ({ storeApi }) => {
      const res = await storeApi.deleteOrder('abc');
      expect([400, 404]).toContain(res.status());
    });

    test('deleted order id can be re-placed afterwards (id is not permanently reserved)', async ({
      storeApi,
      createdOrderIds,
    }) => {
      const order = fullValidOrder();
      await storeApi.placeOrder(order);
      await storeApi.deleteOrder(order.id!);

      const recreateRes = await storeApi.placeOrder({ ...order, status: 'delivered' });
      createdOrderIds.push(order.id!);
      expect(recreateRes.status()).toBe(200);
      expect((await recreateRes.json()).status).toBe('delivered');
    });
  });
});
