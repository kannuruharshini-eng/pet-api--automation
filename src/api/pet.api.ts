import { APIRequestContext, APIResponse } from '@playwright/test';
import { InvalidPetPayload, Pet, PetStatus } from '../types/pet.types';

/**
 * Thin, typed wrapper around the /pet endpoints of the Swagger Petstore API.
 * Keeping every raw request call in one place means spec files stay readable
 * and any change to the API surface (headers, base path, etc.) is a one-line fix.
 *
 * Every method returns the raw APIResponse so spec files can assert on
 * status code, headers AND body without this wrapper hiding information.
 *
 * NOTE ON PATHS: every path below is relative WITHOUT a leading slash ('pet', not
 * '/pet'). This is required for baseURL ('.../v2/') to resolve correctly — see the
 * comment in playwright.config.ts. Do not add a leading slash here or /v2 gets dropped.
 */
export class PetApi {
  constructor(private readonly request: APIRequestContext) {}

  /** POST /pet — Add a new pet to the store */
  async createPet(payload: Pet | InvalidPetPayload): Promise<APIResponse> {
    return this.request.post('pet', { data: payload });
  }

  /** PUT /pet — Update an existing pet */
  async updatePet(payload: Pet | InvalidPetPayload): Promise<APIResponse> {
    return this.request.put('pet', { data: payload });
  }

  /** GET /pet/{petId} — Find pet by ID */
  async getPetById(petId: number | string): Promise<APIResponse> {
    return this.request.get(`pet/${petId}`);
  }

  /** DELETE /pet/{petId} — Deletes a pet */
  async deletePet(petId: number | string, apiKey?: string): Promise<APIResponse> {
    return this.request.delete(`pet/${petId}`, {
      headers: apiKey ? { api_key: apiKey } : undefined,
    });
  }

  /** POST /pet/{petId} — Updates a pet in the store with form data */
  async updatePetWithForm(
    petId: number | string,
    form: { name?: string; status?: string }
  ): Promise<APIResponse> {
    return this.request.post(`pet/${petId}`, {
      form: form as Record<string, string>,
    });
  }

  /** GET /pet/findByStatus?status=... */
  async findByStatus(status: PetStatus | string | string[]): Promise<APIResponse> {
    const statuses = Array.isArray(status) ? status : [status];
    const params = statuses.map((s) => `status=${encodeURIComponent(s)}`).join('&');
    return this.request.get(`pet/findByStatus?${params}`);
  }

  /** GET /pet/findByStatus with no query param at all (edge case helper) */
  async findByStatusRaw(queryString: string): Promise<APIResponse> {
    return this.request.get(`pet/findByStatus${queryString ? `?${queryString}` : ''}`);
  }

  /** POST /pet/{petId}/uploadImage — multipart file upload */
  async uploadImage(
    petId: number | string,
    file: { name: string; mimeType: string; buffer: Buffer },
    additionalMetadata?: string
  ): Promise<APIResponse> {
    return this.request.post(`pet/${petId}/uploadImage`, {
      multipart: {
        ...(additionalMetadata ? { additionalMetadata } : {}),
        file,
      },
    });
  }

  /** Send a raw/malformed JSON body — used for malformed-payload negative tests */
  async createPetRaw(rawBody: string, contentType = 'application/json'): Promise<APIResponse> {
    return this.request.post('pet', {
      headers: { 'Content-Type': contentType },
      data: rawBody,
    });
  }
}
