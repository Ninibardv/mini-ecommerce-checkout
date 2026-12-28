# Mini E-commerce Checkout

Full-stack technical assignment: browse products, manage a cart, place orders.
Priorities: reliability, simplicity, security, and decisions that are easy to explain.

Do not change the architecture below without the owner's agreement.

## Stack

- Backend: NestJS 11, Prisma 7, PostgreSQL 17, Jest, Supertest
- Frontend: React 19, Vite, Tailwind CSS 4, Zustand (cart), TanStack Query (server data), Vitest, React Testing Library
- TypeScript 5.9 in strict mode, npm, exact dependency versions, committed lockfiles
- Do not upgrade to TypeScript 7, Prisma 8 or NestJS 12: the tooling here depends on the current major versions

## Structure

- `backend/src/<feature>/`: module, controller, service, `dto/`
- `backend/src/prisma/`: `PrismaService`
- `backend/src/common/`: cross-feature HTTP code
- `backend/src/app.setup.ts`: global prefix, pipes and filters shared by the app and the tests
- `backend/prisma/`: schema, migrations, seed
- `backend/test/`: integration tests
- `frontend/src/api/`: HTTP client and query hooks
- `frontend/src/cart/`: cart store and calculations
- `frontend/src/orders/`: saved order tokens and the unconfirmed order
- `frontend/src/pages/`, `frontend/src/components/`, `frontend/src/lib/`
- `frontend/public/products/`: product images, described in `docs/image-credits.md`

The two applications are independent: no shared package and no monorepo tooling.

## Architecture rules

- Controllers handle HTTP only. Services hold business logic and use `PrismaService` directly, without a repository layer.
- The cart lives in the browser and stores product ids, quantities and the last price the customer saw. That price is used only to report a price change, never to calculate.
- `buildCart` is the only place in the frontend that calculates totals. It always uses current prices from the API.
- Item counts are units. The header and the cart heading count every unit in the cart. The summary separates units that cannot be bought and leaves them out of the totals.
- The cart never changes a chosen quantity by itself. It reports the problem and lets the customer decide.
- Data from `localStorage` is validated before use.
- The database is the only source of prices and stock. Client prices are never used in a calculation.
- Money is an integer number of USD cents in fields named `*Cents`. Format it only for display.
- `subtotalCents` equals `totalCents`: there is no tax or shipping.
- Order statuses are `CONFIRMED` and `CANCELLED`. Cancelling changes the status and returns stock in one transaction. Cancelling again returns `409 ORDER_NOT_CANCELLABLE`.
- Order items keep a snapshot of the product name and unit price.
- Stock changes only through conditional updates inside a transaction, in ascending product id order to avoid deadlocks.
- Important invariants also have database constraints.
- No personal data is collected.

### Guest order access token

- The browser creates a token before the first create request: 32 random bytes from `crypto.getRandomValues`, base64url without padding (exactly 43 characters). The client creates it so that it is not lost when a response is lost.
- It is sent only in the `X-Order-Token` header, for creating, reading and cancelling an order. The format and length are strictly validated.
- The database stores only its SHA-256 hash as lowercase hex. Hashes are compared with `timingSafeEqual`.
- The token and its hash never appear in logs, error responses or URLs.
- Creating: a missing or malformed `X-Order-Token` or `Idempotency-Key` header returns `400 VALIDATION_ERROR`.
- Reading or cancelling: a missing token returns `401`. A malformed or wrong token returns the same `404` as an order that does not exist.

### Idempotent order creation

- `POST /api/orders` requires an `Idempotency-Key` header containing a UUID. The key is unique in the database.
- One transaction does everything, in this order: take `pg_advisory_xact_lock` for the key, look for an existing order, change stock, create the order.
- A repeated request returns the existing order only if the product ids, quantities, `expectedTotalCents` and token all match. Item order does not matter. Otherwise it returns `409 IDEMPOTENCY_KEY_REUSED`.
- Repeating the request for a cancelled order returns that cancelled order and never creates a new one.
- A failed attempt rolls back and does not use up the key.
- The client saves the key and token in `localStorage` before sending, and reuses them after a network error or page reload until the outcome is known. The saved request is never replaced while its outcome is unknown: a changed cart has to wait until it is finished. Every new order gets a new pair.
- The outcome is known only after a success or an error response below 500 with an error code. Anything else keeps the pair and offers a retry.
- A retry repeats the saved request exactly, including its old items and total, whatever the cart contains now.
- A completed order takes only its own units out of the cart, once, after rereading the cart from `localStorage`. Products added meanwhile, also in another tab, stay.
- Raw SQL is always parameterized with Prisma tagged templates. Never use `$queryRawUnsafe` or `$executeRawUnsafe`.

## API rules

- Routes start with `/api`.
- Request bodies are validated by DTO classes. Unknown fields are rejected.
- Errors have the shape `{ statusCode, code, message, details? }`. Internal details are never returned.
- Secrets travel in headers, never in URLs, and are never logged.

## Code style

- No `any`, no unexplained type assertions, no `eslint-disable` without a reason.
- Prefer small functions and early returns. Add an abstraction only when it has a second real use.
- Comment only to explain why, when the code cannot show it.
- Prettier and ESLint must pass.

## Interface

- The shop is called Deskform and sells workspace and technology accessories.
- Light mode and monochrome: white and light gray surfaces, graphite text, black primary buttons. Red (`danger`) is only for removing products and clearing the cart. Product images are the visual focus. Design tokens are in the `@theme` block of `frontend/src/index.css`: use them instead of new color values.
- Categories are a presentation detail: `frontend/src/lib/categories.ts` assigns products by id, and the chosen one is in the `category` query parameter. The API has no category field.
- Everything works with a keyboard, has a visible focus state and an accessible name that starts with the visible text.
- Images and fonts are served by the application, never by an external service.

## Naming

- Files: `kebab-case.ts` with a role suffix (`orders.service.ts`); React components: `PascalCase.tsx`
- Classes, types and components: `PascalCase`; variables and functions: `camelCase`; error codes: `UPPER_SNAKE_CASE`
- Database tables and columns: `snake_case`, mapped to `camelCase` in Prisma
- Tests: `*.spec.ts` (backend unit), `*.integration-spec.ts` (backend with a database), `*.test.ts(x)` (frontend)

## Testing

- Test behaviour, not implementation. Every business rule and bug fix needs a test.
- Database behaviour is tested against real PostgreSQL, never with a mocked Prisma client.
- Integration tests use only `TEST_DATABASE_URL`, whose database name must end with `_test`.
- Required coverage: order creation, insufficient stock, rollback, concurrency, price manipulation, validation, order access, cancellation.

## Workflow

- Work in agreed stages, with one commit per stage. Do not start the next stage or push without approval.
- Never run `npm audit fix --force`. Known vulnerabilities are listed in `docs/dependency-audit.md`, other limitations in `docs/known-limitations.md`.
- Docker commands use only the `checkout` Colima profile, for example `DOCKER_CONTEXT=colima-checkout docker-compose up -d --wait db`.
- The `migrate` image is the only one with the Prisma CLI. The `api` image must not contain it or any development dependency.
- Before a commit, run in both applications: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
