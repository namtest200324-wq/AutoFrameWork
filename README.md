# Playwright + TypeScript Automation Framework

UI tests for **SauceDemo** (https://www.saucedemo.com) and API tests for **Restful Booker**
(https://restful-booker.herokuapp.com), in one reusable framework.

- Playwright Test, TypeScript (strict), Node.js 20+
- Page Object Model (`data-test` ids first, no fixed waits)
- Typed `ApiClient` with auto-auth, zod schema validation and 429/5xx backoff
- dev / staging / prod via `.env` files
- Reports: Playwright HTML, JUnit XML, Allure
- ESLint (type-aware) + Prettier, GitHub Actions CI

---

## 1. Project structure

```
playwright.config.ts            Projects, reporters, retries, failure artifacts
.env.example                    Every supported variable, documented
eslint.config.mjs               Lint rules (no any, no waitForTimeout, ...)
tsconfig.json                   Strict TypeScript
.github/workflows/playwright.yml

src/
  config/env.ts                 Loads .env files -> typed `env` object (only place reading process.env)
  data/saucedemo.data.ts        SauceDemo test data: users, products, checkout info, messages
  data/restfulbooker.data.ts    Restful Booker test data: credentials, booking bodies, expected texts
  fixtures/
    base.fixture.ts             Shared fixtures: apiContext, cleanup
    saucedemo.fixture.ts        SauceDemo page objects + loggedInInventory precondition
    restfulbooker.fixture.ts    Restful Booker: bookerToken (once per worker), booker, publicBooker
  pages/
    BasePage.ts                 goto, click, fill, waitForVisible, getText, expectOnPage
    saucedemo/
      SauceLoginPage.ts
      InventoryPage.ts          Products, sorting, add/remove buttons
      SauceCartPage.ts          Cart page + CartItemList (shared with checkout overview)
      CheckoutPages.ts          CheckoutInfoPage, CheckoutOverviewPage, CheckoutCompletePage
      HeaderComponent.ts        Cart link + badge
  api/
    ApiClient.ts                GET/POST/PUT/PATCH/DELETE, auth (bearer or cookie), retry, schema checks, timing
    endpoints/restfulbooker/
      AuthApi.ts                POST /auth
      BookingApi.ts             /ping and /booking CRUD + zod schemas
  utils/
    dataFactory.ts              Unique fake data: uniqueEmail(), buildFullName(), ...
    helpers.ts                  backoff, uniqueId, parseMoney, CleanupStack, ...

tests/
  saucedemo/
    login.spec.ts               TC01 valid login, TC02 locked-out, TC07 wrong password, TC08 empty fields
    cart.spec.ts                TC03 add items + remove one, TC09 remove all items
    sorting.spec.ts             TC04 sort by price low to high
    checkout.spec.ts            TC05 end-to-end checkout, TC06 missing first name
    navigation.spec.ts          TC10 cancel checkout, logout, direct URL blocked
  restfulbooker/
    ping.api.spec.ts            API01 health check
    auth.api.spec.ts            API03 invalid credentials
    booking-lifecycle.api.spec.ts  API02, API04-API08 chained: token -> create -> get -> PUT -> PATCH -> DELETE
    booking-negative.api.spec.ts   API09 update without auth (403), API10 unknown id (404)
```

---

## 2. Setup

```bash
npm ci                                   # install dependencies
npx playwright install chromium          # add --with-deps on Linux
```

The SauceDemo suite needs no `.env` file. To override settings, copy `.env.example` to `.env`.

The Allure report needs **Java 8+** on your PATH. HTML and JUnit reports need nothing extra.

---

## 3. Environment setup

`src/config/env.ts` loads values in this order. The first value found wins:

1. Real environment variables (CI variables, `export X=...`)
2. `.env.<TEST_ENV>`, e.g. `.env.staging`
3. `.env`

| Variable                                                      | Default                                | Purpose                                                                                  |
| ------------------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------- |
| `SAUCE_DEMO_URL`                                              | `https://www.saucedemo.com`            | SauceDemo base URL                                                                       |
| `RESTFUL_BOOKER_URL`                                          | `https://restful-booker.herokuapp.com` | Restful Booker base URL                                                                  |
| `BOOKER_USERNAME` / `BOOKER_PASSWORD`                         | `admin` / `password123`                | Restful Booker auth (public demo account)                                                |
| `HEADLESS`                                                    | `true`                                 | `false` shows the browser                                                                |
| `SLOW_MO`                                                     | `0`                                    | Delay in ms before every browser action, to watch tests run (e.g. `500`). Keep `0` in CI |
| `EXPECT_TIMEOUT`                                              | `10000`                                | Default `expect()` timeout (ms)                                                          |
| `SLOW_TIMEOUT`                                                | `30000`                                | For known slow pages only                                                                |
| `BASE_URL`, `API_URL`, `USER_EMAIL`, `USER_PASSWORD`, `API_*` | –                                      | For an app with an API, used by `ApiClient`/`apiContext` (see `.env.example`)            |

```bash
npm run test:dev        # TEST_ENV=dev      -> reads .env.dev
npm run test:staging    # TEST_ENV=staging  -> reads .env.staging
npm run test:prod       # TEST_ENV=prod     -> smoke tests only
```

`.env*` files are git-ignored except `.env.example`. Never commit credentials.

---

## 4. Running tests

| Command                                              | What it does                                            |
| ---------------------------------------------------- | ------------------------------------------------------- |
| `npm test`                                           | Everything                                              |
| `npm run test:saucedemo`                             | SauceDemo suite (Chromium, 1280x720)                    |
| `npm run test:api`                                   | Restful Booker API suite (no browser)                   |
| `npm run test:api:smoke`                             | API smoke tests only (API01, API02, API04)              |
| `npm run test:api:lifecycle`                         | Chained booking lifecycle (API02, API04–API08)          |
| `npm run test:smoke`                                 | Tests tagged `@smoke` (TC01, TC05, API01, API02, API04) |
| `npm run test:regression`                            | Tests tagged `@regression`                              |
| `npm run test:ui`                                    | Tests tagged `@ui`                                      |
| `npm run test:headed`                                | Visible browser                                         |
| `npm run test:demo`                                  | Visible browser, 500 ms slow motion, one test at a time |
| `npm run report`                                     | Open the last HTML report                               |
| `npm run allure:generate` then `npm run allure:open` | Build and open the Allure report                        |
| `npm run lint` / `npm run lint:fix`                  | ESLint                                                  |
| `npm run format` / `npm run format:check`            | Prettier                                                |
| `npm run typecheck`                                  | `tsc --noEmit`                                          |

```bash
npx playwright test tests/saucedemo/checkout.spec.ts   # one file
npx playwright test -g "TC03"                         # by test case id
npx playwright test --debug                            # step through with the inspector
npx playwright test --ui                               # Playwright's interactive UI mode
npx playwright show-trace test-results/<test>/trace.zip
```

### Test cases

| ID   | Test                                                                     | File                 | Tags                   |
| ---- | ------------------------------------------------------------------------ | -------------------- | ---------------------- |
| TC01 | Valid login                                                              | `login.spec.ts`      | @ui @smoke @regression |
| TC02 | Locked-out user shows error, error can be closed                         | `login.spec.ts`      | @ui @regression        |
| TC03 | Add 2 items, verify badge/buttons/cart, remove one                       | `cart.spec.ts`       | @ui @regression        |
| TC04 | Sort by price low to high, exact order + ascending                       | `sorting.spec.ts`    | @ui @regression        |
| TC05 | End-to-end checkout, totals, confirmation                                | `checkout.spec.ts`   | @ui @smoke @regression |
| TC06 | Checkout with missing first name shows validation error                  | `checkout.spec.ts`   | @ui @regression        |
| TC07 | Wrong password: error, stays on login, username kept                     | `login.spec.ts`      | @ui @regression        |
| TC07 | Password field cleared after failed login (**known issue**, `test.fail`) | `login.spec.ts`      | @ui @regression        |
| TC08 | Empty username, then empty password: required errors                     | `login.spec.ts`      | @ui @regression        |
| TC09 | Remove all items from cart, empty cart, Continue Shopping                | `cart.spec.ts`       | @ui @regression        |
| TC10 | Cancel checkout, logout, direct URL to inventory blocked                 | `navigation.spec.ts` | @ui @regression        |
| TC10 | Cart cleared after logout (**known issue**, `test.fail`)                 | `navigation.spec.ts` | @ui @regression        |

**Known issues.** Two expectations from the written test cases do not match SauceDemo's
real behaviour. Each is its own test marked with `test.fail()` and a "known issue"
annotation. It passes while the site behaves as it does today, and Playwright flags it
if the behaviour changes:

- TC07: after a failed login the password field is **not** cleared.
- TC10: logout does **not** clear the cart (it is kept in localStorage).

TC07's error text is checked without the trailing full stop in the test case, because
the site shows it without one.

### API test cases (Restful Booker)

| ID    | Test                                                        | File                            | Tags                    |
| ----- | ----------------------------------------------------------- | ------------------------------- | ----------------------- |
| API01 | `GET /ping`: 201, text "Created", < 3000 ms                 | `ping.api.spec.ts`              | @api @smoke @regression |
| API02 | `POST /auth` valid: token (length > 10), saved for API06-08 | `booking-lifecycle.api.spec.ts` | @api @smoke @regression |
| API03 | `POST /auth` invalid: 200 + "Bad credentials", no token     | `auth.api.spec.ts`              | @api @regression        |
| API04 | `POST /booking`: bookingid > 0, every field echoed back     | `booking-lifecycle.api.spec.ts` | @api @smoke @regression |
| API05 | `GET /booking/{id}`: fields, dates, JSON content type       | `booking-lifecycle.api.spec.ts` | @api @regression        |
| API06 | `PUT` with token cookie: full update                        | `booking-lifecycle.api.spec.ts` | @api @regression        |
| API07 | `PATCH` with token cookie: changed + preserved fields       | `booking-lifecycle.api.spec.ts` | @api @regression        |
| API08 | `DELETE`: 201 "Created", then `GET` 404 "Not Found"         | `booking-lifecycle.api.spec.ts` | @api @regression        |
| API09 | `PUT` without auth: 403, booking unchanged                  | `booking-negative.api.spec.ts`  | @api @regression        |
| API10 | `GET /booking/999999`: 404 "Not Found", not a booking       | `booking-negative.api.spec.ts`  | @api @regression        |

**Chained tests.** API02 and API04-API08 run in order (`mode: 'serial'`) and share the
token and booking id, as the test cases describe. If one fails, the rest of the chain is
skipped, and a retry reruns the chain from API02. `afterAll` deletes the booking if the
chain stopped early. All other API tests are independent and run in parallel.

**Shared public API.** Restful Booker is used by many people. Every booking a test
creates is deleted afterwards, so the suite leaves nothing behind.

### Reports & artifacts

| Output                                           | Location                    |
| ------------------------------------------------ | --------------------------- |
| HTML report                                      | `reports/html/`             |
| JUnit XML                                        | `reports/junit/results.xml` |
| Allure raw results                               | `allure-results/`           |
| Screenshot, video, trace (**failed tests only**) | `test-results/<test-name>/` |

---

## 5. How the framework works

### Fixtures

SauceDemo specs import from the SauceDemo fixture file:

```ts
import { test, expect } from '../../src/fixtures/saucedemo.fixture';
```

| Fixture                                                                                                           | What you get                                                              |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `sauceLoginPage`, `inventoryPage`, `cartPage`, `checkoutInfoPage`, `checkoutOverviewPage`, `checkoutCompletePage` | Page objects bound to the test's page                                     |
| `loggedInInventory`                                                                                               | Precondition: logged in as `standard_user`, on the Inventory page         |
| `apiContext`                                                                                                      | `{ client }`, an authenticated `ApiClient` (from `base.fixture.ts`)       |
| `cleanup`                                                                                                         | `cleanup.add(label, fn)`. Runs after the test, pass or fail, newest first |

```ts
test('TC03 - ...', async ({ loggedInInventory: inventory, cartPage }) => {
  await inventory.addToCart(products.backpack);
  await inventory.header.openCart();
  await cartPage.cartItems.expectExactly([products.backpack]);
});
```

SauceDemo keeps its cart in the browser, and every test gets a fresh browser context,
so tests are isolated and need no cleanup.

### Test data

- **Fixed, published data** (demo users, products, expected messages) lives in `src/data/saucedemo.data.ts`. Tests never contain raw strings like `'standard_user'`.
- **Unique generated data** (emails, names, zip codes) comes from `src/utils/dataFactory.ts`.

### Retries & stability

| Layer        | Behaviour                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| Test retries | 2 on CI, 1 locally                                                                                      |
| UI           | No sleeps. Locators auto-wait and `expect()` auto-retries                                               |
| API          | `ApiClient` retries **only 429 and 5xx**, up to 3 times, with exponential backoff. 4xx is never retried |
| Parallelism  | `fullyParallel: true`. Tests must not depend on each other                                              |
| Evidence     | `screenshot: only-on-failure`, `video` and `trace: retain-on-failure`                                   |

---

## 6. How to add a new page

1. Create `src/pages/saucedemo/ProductDetailsPage.ts`:

   ```ts
   import { expect, type Locator } from '@playwright/test';
   import { BasePage } from '../BasePage';
   import { HeaderComponent } from './HeaderComponent';

   export class ProductDetailsPage extends BasePage {
     protected readonly path = '/inventory-item.html';

     static readonly ids = {
       name: 'inventory-item-name',
       price: 'inventory-item-price',
       back: 'back-to-products',
     } as const;

     readonly header = new HeaderComponent(this.page);

     get name(): Locator {
       return this.page.getByTestId(ProductDetailsPage.ids.name);
     }

     async waitForLoaded(): Promise<void> {
       await expect(this.name).toBeVisible();
     }

     async backToProducts(): Promise<void> {
       await this.click(ProductDetailsPage.ids.back);
     }
   }
   ```

2. Add a fixture in `saucedemo.fixture.ts`. Add `productDetailsPage: ProductDetailsPage;` to the interface, then:

   ```ts
   productDetailsPage: async ({ page }, use) => { await use(new ProductDetailsPage(page)); },
   ```

3. Use it in a spec under `tests/saucedemo/`.

**Page rules:**

- Find elements by `getByTestId` first (it reads `data-test` in the SauceDemo project), then `getByRole` or `getByLabel`.
- Never use XPath or long CSS chains.
- Keep URLs, credentials and test data out of page classes.
- Never call `waitForTimeout`. ESLint fails the build if you do.

---

## 7. How to add an API endpoint

When an app under test has an API, wrap each resource in an endpoint class:

1. Create `src/api/endpoints/ProductApi.ts`:

   ```ts
   import { z } from 'zod';
   import type { ApiClient } from '../ApiClient';

   export const ProductSchema = z.object({
     id: z.number(),
     name: z.string().min(1),
     price: z.number().nonnegative(),
   });
   export type Product = z.infer<typeof ProductSchema>;

   export class ProductApi {
     static readonly basePath = '/products';
     constructor(private readonly client: ApiClient) {}

     async getById(id: number): Promise<Product> {
       const res = await this.client.get(`${ProductApi.basePath}/${id}`, {
         expectedStatus: 200, // status check
         schema: ProductSchema, // shape check + TypeScript type
       });
       return res.body;
     }
   }
   ```

2. Add it to `ApiContext` in `base.fixture.ts`:

   ```ts
   export interface ApiContext {
     client: ApiClient;
     products: ProductApi;
   }
   // in the apiContext fixture:
   await use({ client, products: new ProductApi(client) });
   ```

3. Set `API_URL`, `USER_EMAIL`, `USER_PASSWORD` and the `API_*` login settings in `.env`.
4. Write `tests/<app>/products.api.spec.ts`. Register cleanup for everything you create.

---

## 8. CI (GitHub Actions)

`.github/workflows/playwright.yml` runs on push and PR to `main`/`master`, and manually with an
environment and optional tag filter (e.g. `@smoke`). It runs `npm ci`, lint, typecheck,
installs Chromium and runs `playwright test`. No secrets are needed for SauceDemo.

- **Always uploaded:** HTML report, JUnit XML, Allure results.
- **Uploaded on failure:** `test-results/` (screenshots, videos, traces).

---

## 9. Troubleshooting

| Symptom                                    | Fix                                                                                                          |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Element not found on a test id             | Check the id in the page's `ids` map. SauceDemo uses `data-test` (set per project in `playwright.config.ts`) |
| `USER_EMAIL and USER_PASSWORD must be set` | Only for `apiContext`: fill them in `.env`                                                                   |
| `response does not match schema`           | The API shape differs from the zod schema. Update the schema (or report a bug)                               |
| `allure: command not found` / Java error   | Install Java 8+, or use the HTML report                                                                      |
| A test only fails in parallel              | It depends on shared state. Make each test set up its own data                                               |
