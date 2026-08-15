import { Order } from '../types/store.types';

/**
 * Generates a collision-free numeric id, same scheme as uniquePetId() in pet.data.ts,
 * kept as a separate function so order ids and pet ids never accidentally alias.
 */
export function uniqueOrderId(): number {
  return Number(`${Date.now()}${Math.floor(Math.random() * 1000)}`.slice(0, 15)) + 1;
}

export function fullValidOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: uniqueOrderId(),
    petId: uniqueOrderId(),
    quantity: 1,
    shipDate: new Date().toISOString(),
    status: 'placed',
    complete: false,
    ...overrides,
  };
}

/** Petstore documents order ids 1-10 as pre-seeded sample data with guaranteed 200 responses */
export function seededOrderId(): number {
  return Math.floor(Math.random() * 10) + 1; // 1..10
}

export function minimalOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: uniqueOrderId(),
    petId: uniqueOrderId(),
    ...overrides,
  };
}

export function orderWithZeroQuantity(): Order {
  return fullValidOrder({ quantity: 0 });
}

export function orderWithNegativeQuantity(): Order {
  return fullValidOrder({ quantity: -5 });
}

export function orderWithLargeQuantity(): Order {
  return fullValidOrder({ quantity: 1_000_000 });
}

export function orderWithFutureShipDate(): Order {
  const future = new Date();
  future.setFullYear(future.getFullYear() + 5);
  return fullValidOrder({ shipDate: future.toISOString() });
}

export function orderWithPastShipDate(): Order {
  const past = new Date('2000-01-01T00:00:00.000Z');
  return fullValidOrder({ shipDate: past.toISOString() });
}

export function orderWithCompleteTrue(): Order {
  return fullValidOrder({ complete: true });
}

export function orderForEachStatus(status: Order['status']): Order {
  return fullValidOrder({ status });
}
