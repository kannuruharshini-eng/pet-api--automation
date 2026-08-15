import { defineConfig } from '@playwright/test';

/**
 * Swagger Petstore public demo server.
 * NOTE: This is a shared, unauthenticated public sandbox reset periodically by SmartBear.
 * Data is not guaranteed to persist between runs, and other consumers of the same server
 * hit the same records — tests are written defensively (unique ids, no ordering assumptions).
 */
//
// IMPORTANT — trailing slash is required, not cosmetic.
// Playwright resolves relative request paths against `baseURL` using the WHATWG URL spec.
// If baseURL has a path segment (`/v2`) with NO trailing slash, that segment is treated as
// a "file" and gets replaced by the first path segment of the request, silently dropping /v2:
//   new URL('pet', 'https://host/v2')   -> https://host/pet      ✗ /v2 lost
//   new URL('pet', 'https://host/v2/')  -> https://host/v2/pet   ✓ correct
// This must be paired with request paths in src/api/*.ts that do NOT start with '/'
// (a leading slash also resets to root regardless of trailing slash on baseURL).
const BASE_URL = process.env.BASE_URL || 'https://petstore.swagger.io/v2/';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false, // shared public server -> avoid create/delete races across spec files
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: BASE_URL,
    extraHTTPHeaders: {
      Accept: 'application/json',
    },
    trace: 'retain-on-failure',
  },
});
