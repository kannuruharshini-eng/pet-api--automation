# Swagger Petstore — Pet, Store & User Module API Test Suite (Playwright)

Playwright API automation for the `/pet`, `/store`, and `/user` endpoints of the [Swagger Petstore](https://petstore.swagger.io/) demo API. 176 tests across 17 spec files.

## Coverage

### Pet module (`tests/pet/`)

| File | Endpoint | Focus |
|---|---|---|
| `create-pet.spec.ts` | `POST /pet` | valid payloads, boundary ids, unicode/long names, missing/invalid fields, malformed JSON |
| `get-pet.spec.ts` | `GET /pet/{petId}` | found/not-found, deleted pet, invalid id formats |
| `update-pet.spec.ts` | `PUT /pet` | full/partial update, non-existent id, bad types, concurrency |
| `update-pet-form-data.spec.ts` | `POST /pet/{petId}` | form-encoded name/status updates, invalid status |
| `delete-pet.spec.ts` | `DELETE /pet/{petId}` | delete + verify gone, double-delete idempotency, api_key header |
| `find-by-status.spec.ts` | `GET /pet/findByStatus` | single/multi status, invalid status (400), case sensitivity |
| `upload-image.spec.ts` | `POST /pet/{petId}/uploadImage` | multipart upload, metadata, non-image file, empty file |

### Store module (`tests/store/`)

| File | Endpoint | Focus |
|---|---|---|
| `place-order.spec.ts` | `POST /store/order` | every status value, quantity boundaries (0, negative, 1M), past/future shipDate, overwrite-on-duplicate-id, bad types, malformed JSON, no FK enforcement on petId |
| `get-order.spec.ts` | `GET /store/order/{orderId}` | found/not-found, deleted order, the documented "ids 1-10 are pre-seeded" quirk, id ≤ 0, non-numeric/decimal ids |
| `delete-order.spec.ts` | `DELETE /store/order/{orderId}` | delete + verify gone, double-delete idempotency, id ≤ 0, non-numeric id, recreate-after-delete |
| `get-inventory.spec.ts` | `GET /store/inventory` | response shape (map, not array), value types/non-negativity, content-type, unaffected-by-unrelated-order-ops |

### User module (`tests/user/`)

| File | Endpoint | Focus |
|---|---|---|
| `create-user.spec.ts` | `POST /user` | full/minimal payloads, unicode/script-injection names, duplicate-username overwrite, invalid email, negative status, malformed JSON, special-char usernames |
| `create-users-batch.spec.ts` | `POST /user/createWithArray`, `POST /user/createWithList` | both endpoints parameterized through shared test bodies — multi-user batch, empty array, one-invalid-user-in-batch, duplicate usernames within a batch |
| `get-user.spec.ts` | `GET /user/{username}` | found/not-found, deleted user, case sensitivity, injection-string usernames |
| `update-user.spec.ts` | `PUT /user/{username}` | full update, non-existent username, body/path username mismatch, bad types, empty body |
| `delete-user.spec.ts` | `DELETE /user/{username}` | delete + verify gone, double-delete idempotency, recreate-after-delete |
| `login-logout.spec.ts` | `GET /user/login`, `GET /user/logout` | valid login + rate-limit headers, wrong/missing credentials, logout idempotency, logout-without-login |

Every spec has a `Positive cases` and `Negative / corner cases` block. Assertions check **status code + response body shape/values**, not just status code.

## ⚠️ A note on the target server

`petstore.swagger.io` is SmartBear's **shared public sandbox** — no auth, reset periodically, used by countless other people/tools simultaneously. That means:

- Tests use collision-resistant generated ids (`uniquePetId()`) rather than hardcoded ones.
- A few negative tests assert on a **range** of acceptable status codes (e.g. `[200, 400]`) instead of one fixed value, because the server is known to be more lenient than its own OpenAPI schema in places (e.g. it often doesn't enforce `required: [name, photoUrls]`, or accepts unknown status enum values). The comment above each of those assertions explains the actual observed behavior — treat those tests as living documentation, and tighten them if you point this suite at a stricter backend (e.g. your own deployment of `petstore3.swagger.io`'s OpenAPI 3 clone, or a mocked instance).
- Same applies to `GET /user/login`: the public sandbox does not verify username/password against a stored user, so the "wrong password" and "unknown user" tests assert on a status range rather than a hard 401 — tighten this if you run against a real auth-enforcing deployment.
- `afterEach` in each fixture best-effort deletes anything a test created, but the server can reset independently of your run.

If you'd rather run against a backend you control, swap `BASE_URL` (see below) for a locally hosted Petstore instance — that also fixes the "asserting a range of status codes" issue since you can make the negative cases deterministic.

## Setup

```bash
npm install
npx playwright install
```

## Run

```bash
npm test                    # full suite (pet + store + user)
npm run test:pet            # everything in tests/pet
npm run test:store          # everything in tests/store
npm run test:user           # everything in tests/user
npm run test:create         # just create-pet.spec.ts
npm run test:get            # just get-pet.spec.ts
npm run test:update
npm run test:update-form
npm run test:delete
npm run test:status
npm run test:upload
npm run test:place-order
npm run test:get-order
npm run test:delete-order
npm run test:inventory
npm run test:create-user
npm run test:create-users-batch
npm run test:get-user
npm run test:update-user
npm run test:delete-user
npm run test:login-logout
npm run test:report         # open the last HTML report
```

Point at a different server without editing config:

```bash
BASE_URL=https://petstore3.swagger.io/api/v3 npm test
```

## Project structure

```
src/
  types/pet.types.ts        # Pet/Category/Tag interfaces
  types/store.types.ts      # Order/Inventory interfaces
  types/user.types.ts       # User interface
  api/pet.api.ts             # typed wrapper over every /pet request
  api/store.api.ts           # typed wrapper over every /store request
  api/user.api.ts            # typed wrapper over every /user request
  data/pet.data.ts           # pet test data factories (valid, boundary, malformed)
  data/store.data.ts         # order test data factories (valid, boundary, malformed)
  data/user.data.ts          # user test data factories (valid, boundary, malformed)
  fixtures/pet.fixture.ts    # injects `petApi`, auto-cleans created pets in afterEach
  fixtures/store.fixture.ts  # injects `storeApi`, auto-cleans created orders in afterEach
  fixtures/user.fixture.ts   # injects `userApi`, auto-cleans created users in afterEach
tests/pet/                   # one spec file per pet endpoint
tests/store/                 # one spec file per store endpoint
tests/user/                  # one spec file per user endpoint (batch-create endpoints share a file)
.github/workflows/           # CI: runs the suite on push/PR
```

## ⚠️ baseURL gotcha (already fixed here, documented so it doesn't regress)

If you ever see requests hitting `https://petstore.swagger.io/pet` instead of
`https://petstore.swagger.io/v2/pet` (i.e. `/v2` silently disappears), it's the classic
WHATWG `URL` resolution trap, not a Playwright bug:

```ts
new URL('pet', 'https://host/v2')    // -> https://host/pet      ✗ /v2 lost
new URL('/pet', 'https://host/v2')   // -> https://host/pet      ✗ /v2 lost (leading slash resets to root)
new URL('pet', 'https://host/v2/')   // -> https://host/v2/pet   ✓ correct
```

Playwright's `request.get('/pet')` (or `request.get('pet')` against a base with no
trailing slash) resolves the same way. The fix applied in this repo is two-part and
**both halves are required**:

1. `playwright.config.ts` → `baseURL` ends with a trailing slash: `'https://petstore.swagger.io/v2/'`
2. `src/api/pet.api.ts` and `src/api/store.api.ts` → every path is relative **without** a leading slash (`'pet'`, `'store/order'`, not `'/pet'`, `'/store/order'`)

If you add a new endpoint call anywhere, follow the same "no leading slash" convention or you'll silently start hitting the wrong host path.

## Design notes

- **API wrapper, not raw `request.*` calls in specs** — `PetApi` centralizes endpoint paths/headers so a URL or auth change is a one-line fix, and specs stay readable.
- **Fixture-based cleanup** — any id pushed to `createdPetIds` is deleted after the test, keeping the shared sandbox tidy and preventing flaky id collisions across runs.
- **Corner cases covered per endpoint**: boundary ids (`0`, negative, `Number.MAX_SAFE_INTEGER`), missing required fields, wrong data types, invalid enums, unicode/emoji/script-injection strings, oversized strings, malformed JSON, idempotency (double delete), concurrency (parallel updates), and content-type/header checks.
- **TypeScript strict mode** is on; `InvalidPetPayload` is used deliberately for negative-test payloads that intentionally violate the `Pet` interface.
