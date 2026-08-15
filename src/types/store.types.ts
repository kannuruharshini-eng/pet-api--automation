export type OrderStatus = 'placed' | 'approved' | 'delivered';

export interface Order {
  id?: number;
  petId?: number;
  quantity?: number;
  shipDate?: string; // ISO 8601 date-time
  status?: OrderStatus;
  complete?: boolean;
}

// Loosened variant used to deliberately construct invalid / malformed payloads
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type InvalidOrderPayload = Record<string, any>;

/** GET /store/inventory response: map of status name -> count in stock */
export type Inventory = Record<string, number>;
