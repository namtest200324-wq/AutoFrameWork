# Playwright + TypeScript Automation Framework

One repo for **UI** and **API** tests, sharing the same auth, fixtures and test data.

- Playwright Test, TypeScript (strict), Node.js 20+
- Page Object Model (`data-testid` first, no fixed waits)
- Typed `ApiClient` with auto-auth, zod schema validation and 429/5xx backoff
- Shared fixtures: `authenticatedPage`, `apiContext`, `testUser`, `cleanup`
- dev / staging / prod via `.env` files
- Chromium, Firefox, WebKit, plus a browser-less `api` project
- Reports: Playwright HTML, JUnit XML, Allure
- ESLint (type-aware) + Prettier, GitHub Actions CI

---

## 1. Project structure

```
playwright.config.ts        Projects, reporters, retries, failure artifacts
.env.example                Every supported variable, documented
eslint.config.mjs           Lint rules (no any, no waitForTimeout, ...)
tsconfig.json               Strict TypeScript
.github/workflows/playwright.yml

src/
  config/env.ts             Loads .env files -> typed `env` object (only place reading process.env)
  fixtures/base.fixture.ts  Custom fixtures; import `test`/`expect` from here
  pages/
    BasePage.ts             goto, click, fill, waitForVisible, getText, expectOnPage
    LoginPage.ts
    DashboardPage.ts
  api/
    ApiClient.ts            GET/POST/PUT/PATCH/DELETE, auth, retry, schema checks
    endpoints/UserApi.ts    /users  + zod schemas + payload types
    endpoints/OrderApi.ts   /orders + zod schemas + payload types
  utils/
    dataFactory.ts          Unique fake data: buildUser(), buildOrder(), ...
    helpers.ts              backoff, uniqueId, CleanupStack, ...

tests/
  ui/login.spec.ts          UI login, negative login, API + UI combined flow
  ui/dashboard.spec.ts      Uses authenticatedPage
  api/users.api.spec.ts     Full CRUD + negative cases
  api/orders.api.spec.ts    beforeEach/afterEach setup + cleanup
```

---

## 2. Setup

```bash
# 1. Install dependencies
npm ci                      # or: npm install

# 2. Install browsers (add --with-deps on Linux)
npx playwright install chromium firefox webkit

# 3. Create your env file and fill it in
cp .env.example .env
```

Optional: the Allure report needs **Java 8+** on your PATH. HTML and JUnit reports need nothing extra.

---

## 3. Environment setup

`src/config/env.ts` loads values in this order. The first value found wins:

1. Real environment variables (CI secrets, `export X=...`)
2. `.env.<TEST_ENV>`, e.g. `.env.staging`
3. `.env`

| Variable                       | Required | Default                     | Purpose                                                                       |
| ------------------------------ | -------- | --------------------------- | ----------------------------------------------------------------------------- |
| `BASE_URL`                     | yes      | `http://localhost:3000`     | Web app root; `page.goto('/login')` is relative to it                         |
| `API_URL`                      | yes      | `http://localhost:3000/api` | API root; endpoint paths are appended                                         |
| `USER_EMAIL` / `USER_PASSWORD` | yes      | –                           | Existing account for `authenticatedPage` and API auth                         |
| `API_LOGIN_PATH`               |          | `/auth/login`               | Login endpoint (relative to `API_URL`)                                        |
| `API_TOKEN_FIELD`              |          | `token`                     | Where the token is in the login response; dot paths work (`data.accessToken`) |
| `API_AUTH_SCHEME`              |          | `Bearer`                    | Sent as `Authorization: <scheme> <token>`                                     |
| `TEST_ID_ATTRIBUTE`            |          | `data-testid`               | Attribute used by `getByTestId()`                                             |
| `HEADLESS`                     |          | `true`                      | `false` shows the browser                                                     |
| `EXPECT_TIMEOUT`               |          | `10000`                     | Default `expect()` timeout (ms)                                               |
| `SLOW_TIMEOUT`                 |          | `30000`                     | Used only for known slow pages (see `DashboardPage`)                          |
| `TEST_EMAIL_DOMAIN`            |          | `example.com`               | Domain for generated emails                                                   |

One file per environment:

```bash
cp .env.example .env.dev
cp .env.example .env.staging
cp .env.example .env.prod

npm run test:dev        # TEST_ENV=dev
npm run test:staging    # TEST_ENV=staging
npm run test:prod       # TEST_ENV=prod, smoke tests only
```

`.env*` files are git-ignored except `.env.example`. Never commit credentials.

---

## 4. Running tests

| Command                                              | What it does                                   |
| ---------------------------------------------------- | ---------------------------------------------- |
| `npm test`                                           | Everything: API project + UI on all 3 browsers |
| `npm run test:ui`                                    | UI tests on Chromium, Firefox, WebKit          |
| `npm run test:api`                                   | API tests only (no browser started)            |
| `npm run test:smoke`                                 | Tests tagged `@smoke`                          |
| `npm run test:regression`                            | Tests tagged `@regression`                     |
| `npm run test:headed`                                | Chromium, visible browser                      |
| `npm run report`                                     | Open the last HTML report                      |
| `npm run allure:generate` then `npm run allure:open` | Build and open the Allure report               |
| `npm run lint` / `npm run lint:fix`                  | ESLint                                         |
| `npm run format` / `npm run format:check`            | Prettier                                       |
| `npm run typecheck`                                  | `tsc --noEmit`                                 |

Useful ad-hoc runs:

```bash
npx playwright test tests/ui/login.spec.ts          # one file
npx playwright test -g "can log in"                 # by title
npx playwright test --grep "@smoke" --grep-invert "@api"
npx playwright test --project=firefox
npx playwright test --debug                          # step through with the inspector
npx playwright test --ui                             # Playwright's interactive UI mode
npx playwright show-trace test-results/<test>/trace.zip
```

### Tags

Tags use Playwright's native `tag` option, so they show in reports and can be filtered:

```ts
test.describe('Login', { tag: '@ui' }, () => {
  test('user can log in', { tag: ['@smoke', '@regression'] }, async ({ loginPage }) => { ... });
});
```

Available tags are `@smoke`, `@regression`, `@ui` and `@api`.

### Reports & artifacts

| Output                                           | Location                    |
| ------------------------------------------------ | --------------------------- |
| HTML report                                      | `reports/html/`             |
| JUnit XML                                        | `reports/junit/results.xml` |
| Allure raw results                               | `allure-results/`           |
| Screenshot, video, trace (**failed tests only**) | `test-results/<test-name>/` |

---

## 5. How the framework works

### Fixtures (`src/fixtures/base.fixture.ts`)

Always import from the fixture file, not from `@playwright/test`:

```ts
import { test, expect } from '../../src/fixtures/base.fixture';
```

| Fixture                      | Scope  | What you get                                                              |
| ---------------------------- | ------ | ------------------------------------------------------------------------- |
| `apiContext`                 | test   | `{ client, users, orders }`, already authenticated                        |
| `testUser`                   | test   | A new user created via API, deleted after the test. Has `.password`       |
| `cleanup`                    | test   | `cleanup.add(label, fn)`. Runs after the test, pass or fail, newest first |
| `authenticatedPage`          | test   | The normal `page`, already logged in as `USER_EMAIL`                      |
| `loginPage`, `dashboardPage` | test   | Page objects bound to `page`                                              |
| `apiToken`                   | worker | API login done **once per worker** and reused by all its tests            |
| `authStorageState`           | worker | UI login done **once per worker**, saved to `.auth/`                      |

Fixtures are lazy. A test that never asks for `apiContext` never logs in to the API.

**Example: API + UI in one test** (from `tests/ui/login.spec.ts`)

```ts
test('user created via API can log in via UI', async ({ loginPage, page, testUser }) => {
  await loginPage.goto();
  await loginPage.login(testUser.email, testUser.password);
  await new DashboardPage(page).expectLoggedInAs(testUser.name);
}); // testUser is deleted automatically
```

### Test data & cleanup

- `dataFactory.ts` generates unique data on every call, e.g. `qa-auto-<time><random>@example.com`. Parallel runs never collide, and leftovers are easy to find by the `qa-auto` prefix.
- Register every resource **right after you create it**:

  ```ts
  const order = await orders.create(buildOrder(owner.id));
  cleanup.add(`order ${order.id}`, () => orders.deleteIfExists(order.id));
  ```

- `deleteIfExists` treats 404 as success, so a test that already deleted the resource does not fail during cleanup.

### Retries & stability

| Layer        | Behaviour                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Test retries | 2 on CI, 1 locally (`playwright.config.ts`)                                                                                                               |
| API          | `ApiClient` retries **only 429 and 5xx**, up to 3 times. Backoff is ~0.5s, 1s, 2s (or the server's `Retry-After`). 4xx is never retried                   |
| UI           | No sleeps. Locators auto-wait and `expect()` auto-retries. Slow pages raise only their own timeout (`env.slowTimeout`, see `DashboardPage.waitForLoaded`) |
| Parallelism  | `fullyParallel: true`. Tests must not depend on each other                                                                                                |
| Evidence     | `screenshot: only-on-failure`, `video` and `trace: retain-on-failure`                                                                                     |

### API response validation

Each endpoint method asserts the **status code** and validates the **body with a zod schema**. The schema also gives the result its TypeScript type:

```ts
const user = await users.create(payload); // 201 checked + UserSchema validated
user.email; // typed as string
```

If the API returns the wrong shape, the test fails with a readable diff, for example `✖ Invalid input: expected string, received undefined → at email`.

---

## 6. How to add a new page

1. Create `src/pages/SettingsPage.ts`:

   ```ts
   import { expect, type Locator } from '@playwright/test';
   import { BasePage } from './BasePage';

   export class SettingsPage extends BasePage {
     protected readonly path = '/settings'; // relative to BASE_URL

     static readonly ids = {
       root: 'settings',
       displayName: 'settings-display-name',
       save: 'settings-save',
       toast: 'toast-success',
     } as const;

     get displayNameInput(): Locator {
       return this.page.getByTestId(SettingsPage.ids.displayName);
     }

     async waitForLoaded(): Promise<void> {
       await this.waitForVisible(SettingsPage.ids.root);
     }

     async changeDisplayName(name: string): Promise<void> {
       await this.fill(this.displayNameInput, name);
       await this.click(SettingsPage.ids.save);
       await expect(this.page.getByTestId(SettingsPage.ids.toast)).toBeVisible();
     }
   }
   ```

2. Optional: expose it as a fixture in `base.fixture.ts`:

   ```ts
   settingsPage: async ({ page }, use) => { await use(new SettingsPage(page)); },
   ```

   Also add `settingsPage: SettingsPage;` to the `TestFixtures` interface.

3. Use it in a spec under `tests/ui/`.

**Page rules:**

- Find elements by `getByTestId` first, then `getByRole` or `getByLabel`.
- Never use XPath or long CSS chains.
- Keep URLs, credentials and test data out of page classes.
- Never call `waitForTimeout`. ESLint fails the build if you do.

---

## 7. How to add a new API endpoint

1. Create `src/api/endpoints/ProductApi.ts`:

   ```ts
   import { z } from 'zod';
   import type { ApiClient } from '../ApiClient';
   import { IdSchema, type Id } from './UserApi';

   export const ProductSchema = z.object({
     id: IdSchema,
     name: z.string().min(1),
     price: z.number().nonnegative(),
   });
   export type Product = z.infer<typeof ProductSchema>;

   export interface CreateProductPayload {
     name: string;
     price: number;
   }

   export class ProductApi {
     static readonly basePath = '/products';
     constructor(private readonly client: ApiClient) {}

     async create(payload: CreateProductPayload): Promise<Product> {
       const res = await this.client.post(ProductApi.basePath, payload, {
         expectedStatus: 201,
         schema: ProductSchema,
       });
       return res.body;
     }

     async deleteIfExists(id: Id): Promise<void> {
       await this.client.delete(`${ProductApi.basePath}/${String(id)}`, {
         expectedStatus: [200, 204, 404],
       });
     }
   }
   ```

2. Add it to `ApiContext` in `base.fixture.ts`:

   ```ts
   export interface ApiContext {
     client: ApiClient;
     users: UserApi;
     orders: OrderApi;
     products: ProductApi;
   }
   // in the apiContext fixture:
   await use({
     client,
     users: new UserApi(client),
     orders: new OrderApi(client),
     products: new ProductApi(client),
   });
   ```

3. Add a `buildProduct()` builder in `dataFactory.ts`.
4. Write `tests/api/products.api.spec.ts`, and register cleanup for everything you create.

For a one-off call with no endpoint class, use `apiContext.client` directly. Without a `schema` the body is typed `unknown`, so you must check it before use.

---

## 8. CI (GitHub Actions)

`.github/workflows/playwright.yml` runs on push and PR to `main`/`master`, and manually with an environment and tag filter. It runs `npm ci`, lint, typecheck, browser install and `playwright test`.

- **Always uploaded:** HTML report, JUnit XML, Allure results.
- **Uploaded on failure:** `test-results/` (screenshots, videos, traces).

To configure it, go to repo **Settings → Environments** and create `dev`, `staging` and `prod`. In each one add:

- Variables: `BASE_URL`, `API_URL`
- Secrets: `USER_EMAIL`, `USER_PASSWORD`

---

## 9. First things to change for your app

1. **`.env`**: set `BASE_URL`, `API_URL` and a real test account.
2. **API auth contract**: set `API_LOGIN_PATH`, `API_TOKEN_FIELD` and `API_AUTH_SCHEME` in `.env`. If your API uses cookies instead of tokens, change `ApiClient.login()`.
3. **Page objects**: update `path` and the `ids` maps in `LoginPage.ts` and `DashboardPage.ts`. Ask your developers to add `data-testid` attributes. If the app already uses another attribute, set `TEST_ID_ATTRIBUTE`.
4. **Schemas & paths**: adjust `UserSchema`, `OrderSchema` and `basePath` in the endpoint classes. If list endpoints are paginated (e.g. `{ data: [...] }`), update `UserListSchema` and `OrderListSchema`.
5. **Login success signal**: `authStorageState` waits for `DashboardPage.waitForLoaded()`. Point it at whatever your app shows after login.
6. Run `npm run test:smoke` and fix selectors until it is green, then expand.

---

## 10. Troubleshooting

| Symptom                                    | Fix                                                                                         |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `USER_EMAIL and USER_PASSWORD must be set` | Create `.env` from `.env.example`                                                           |
| `Login response has no string at "token"`  | Set `API_TOKEN_FIELD` to the real token path                                                |
| `response does not match schema`           | The API shape differs from the zod schema. Update the schema (or report a bug)              |
| Element not found on a test id             | Check `TEST_ID_ATTRIBUTE` and the `ids` map in the page class                               |
| `allure: command not found` / Java error   | Install Java 8+, or use the HTML report                                                     |
| A test only fails in parallel              | It shares data with another test. Use `dataFactory` and `testUser` instead of fixed records |
