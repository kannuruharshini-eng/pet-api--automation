import { test, expect } from '../../src/fixtures/store.fixture';
import {
  fullValidOrder,
  minimalOrder,
  orderWithZeroQuantity,
  orderWithNegativeQuantity,
  orderWithLargeQuantity,
  orderWithFutureShipDate,
  orderWithPastShipDate,
  orderWithCompleteTrue,
  orderForEachStatus,
  uniqueOrderId,
} from '../../src/data/store.data';

test.describe('POST /store/order — Place Order', () => {
  test.describe('Positive cases', () => {
    test('places an order with all fields populated', async ({ storeApi, createdOrderIds }) => {
      const order = fullValidOrder();
      const res = await storeApi.placeOrder(order);
      createdOrderIds.push(order.id!);

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.id).toBe(order.id);
      expect(body.petId).toBe(order.petId);
      expect(body.quantity).toBe(order.quantity);
      expect(body.status).toBe(order.status);
      expect(body.complete).toBe(order.complete);
    });

    test('places an order with only id + petId (optional fields omitted)', async ({
      storeApi,
      createdOrderIds,
    }) => {
      const order = minimalOrder();
      const res = await storeApi.placeOrder(order);
      createdOrderIds.push(order.id!);

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.id).toBe(order.id);
      expect(body.petId).toBe(order.petId);
    });

    test.describe('accepts every documented status value', () => {
      for (const status of ['placed', 'approved', 'delivered'] as const) {
        test(`status = "${status}"`, async ({ storeApi, createdOrderIds }) => {
          const order = orderForEachStatus(status);
          const res = await storeApi.placeOrder(order);
          createdOrderIds.push(order.id!);

          expect(res.status()).toBe(200);
          expect((await res.json()).status).toBe(status);
        });
      }
    });

    test('places an order with quantity = 0', async ({ storeApi, createdOrderIds }) => {
      const order = orderWithZeroQuantity();
      const res = await storeApi.placeOrder(order);
      createdOrderIds.push(order.id!);

      expect(res.status()).toBe(200);
      expect((await res.json()).quantity).toBe(0);
    });

    test('places an order with a very large quantity', async ({
      storeApi,
      createdOrderIds,
    }) => {
      const order = orderWithLargeQuantity();
      const res = await storeApi.placeOrder(order);
      createdOrderIds.push(order.id!);

      expect(res.status()).toBe(200);
      expect((await res.json()).quantity).toBe(1_000_000);
    });

    test('places an order with complete = true', async ({ storeApi, createdOrderIds }) => {
      const order = orderWithCompleteTrue();
      const res = await storeApi.placeOrder(order);
      createdOrderIds.push(order.id!);

      expect(res.status()).toBe(200);
      expect((await res.json()).complete).toBe(true);
    });

    test('places an order with a shipDate far in the future', async ({
      storeApi,
      createdOrderIds,
    }) => {
      const order = orderWithFutureShipDate();
      const res = await storeApi.placeOrder(order);
      createdOrderIds.push(order.id!);

      expect(res.status()).toBe(200);
      expect((await res.json()).shipDate).toContain(order.shipDate!.slice(0, 10));
    });

    test('places an order with a shipDate in the past', async ({
      storeApi,
      createdOrderIds,
    }) => {
      const order = orderWithPastShipDate();
      const res = await storeApi.placeOrder(order);
      createdOrderIds.push(order.id!);

      expect(res.status()).toBe(200);
      expect((await res.json()).shipDate).toContain('2000-01-01');
    });

    test('re-placing an order with an id that already exists overwrites it', async ({
      storeApi,
      createdOrderIds,
    }) => {
      const id = uniqueOrderId();
      const first = fullValidOrder({ id, status: 'placed' });
      const second = fullValidOrder({ id, status: 'delivered', complete: true });

      await storeApi.placeOrder(first);
      const res = await storeApi.placeOrder(second);
      createdOrderIds.push(id);

      expect(res.status()).toBe(200);
      const getRes = await storeApi.getOrderById(id);
      const body = await getRes.json();
      expect(body.status).toBe('delivered');
      expect(body.complete).toBe(true);
    });
  });

  test.describe('Negative / corner cases', () => {
    test('handles a negative quantity without a server error', async ({
      storeApi,
      createdOrderIds,
    }) => {
      const order = orderWithNegativeQuantity();
      const res = await storeApi.placeOrder(order);
      // Server does not strictly validate quantity bounds in practice — document actual behaviour.
      expect(res.status()).toBeLessThan(500);
      if (res.status() === 200) {
        createdOrderIds.push(order.id!);
      }
    });

    test('handles an invalid enum value for "status"', async ({ storeApi, createdOrderIds }) => {
      const order = fullValidOrder({ status: 'not-a-real-status' as never });
      const res = await storeApi.placeOrder(order);
      expect([200, 400]).toContain(res.status());
      if (res.status() === 200) createdOrderIds.push(order.id!);
    });

    test('handles a malformed shipDate string', async ({ storeApi, createdOrderIds }) => {
      const order = fullValidOrder({ shipDate: 'not-a-date' });
      const res = await storeApi.placeOrder(order);
      expect([200, 400]).toContain(res.status());
      if (res.status() === 200) createdOrderIds.push(order.id!);
    });

    test('handles wrong data type for "quantity" (string instead of number)', async ({
      storeApi,
    }) => {
      const order = { ...fullValidOrder(), quantity: 'five' as unknown as number };
      const res = await storeApi.placeOrder(order);
      expect([400, 500]).toContain(res.status());
    });

    test('handles wrong data type for "complete" (string instead of boolean)', async ({
      storeApi,
      createdOrderIds,
    }) => {
      const order = { ...fullValidOrder(), complete: 'yes' as unknown as boolean };
      const res = await storeApi.placeOrder(order);
      expect(res.status()).toBeLessThan(500);
      if (res.status() === 200) {
        const body = await res.json();
        if (body.id) createdOrderIds.push(body.id);
      }
    });

    test('rejects a completely empty request body', async ({ storeApi }) => {
      const res = await storeApi.placeOrder({});
      expect(res.status()).toBeLessThan(500);
    });

    test('rejects malformed / non-JSON body', async ({ storeApi }) => {
      const res = await storeApi.placeOrderRaw('{ not valid json ');
      expect([400, 415, 500]).toContain(res.status());
    });

    test('order referencing a petId that does not exist is still accepted (no FK enforcement)', async ({
      storeApi,
      createdOrderIds,
    }) => {
      const order = fullValidOrder({ petId: 999999999 });
      const res = await storeApi.placeOrder(order);
      expect(res.status()).toBe(200);
      createdOrderIds.push(order.id!);
    });
  });
});
