import { APIRequestContext, APIResponse } from '@playwright/test';
import { InvalidOrderPayload, Order } from '../types/store.types';

/**
 * Thin, typed wrapper around the /store endpoints of the Swagger Petstore API.
 *
 * NOTE ON PATHS: every path below is relative WITHOUT a leading slash ('store/order',
 * not '/store/order') — required for baseURL ('.../v2/') to resolve correctly.
 * See the comment in playwright.config.ts for why.
 */
export class StoreApi {
  constructor(private readonly request: APIRequestContext) {}

  /** POST /store/order — Place an order for a pet */
  async placeOrder(payload: Order | InvalidOrderPayload): Promise<APIResponse> {
    return this.request.post('store/order', { data: payload });
  }

  /** GET /store/order/{orderId} — Find purchase order by ID */
  async getOrderById(orderId: number | string): Promise<APIResponse> {
    return this.request.get(`store/order/${orderId}`);
  }

  /** DELETE /store/order/{orderId} — Delete purchase order by ID */
  async deleteOrder(orderId: number | string): Promise<APIResponse> {
    return this.request.delete(`store/order/${orderId}`);
  }

  /** GET /store/inventory — Returns pet inventories by status */
  async getInventory(): Promise<APIResponse> {
    return this.request.get('store/inventory');
  }

  /** Send a raw/malformed JSON body — used for malformed-payload negative tests */
  async placeOrderRaw(rawBody: string, contentType = 'application/json'): Promise<APIResponse> {
    return this.request.post('store/order', {
      headers: { 'Content-Type': contentType },
      data: rawBody,
    });
  }
}
