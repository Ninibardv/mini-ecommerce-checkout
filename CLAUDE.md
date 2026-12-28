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
- `frontend/src/pages/`, `frontend/src/components/`, `frontend/src/lib/`

The two applications are independent: no shared package and no monorepo tooling.

## Architecture rules

- Controllers handle HTTP only. Services hold business logic and use `PrismaService` directly, without a repository layer.
- The cart lives in the browser and stores only product ids and quantities.
- The database is the only source of prices and stock. Client prices are never used in a calculation.
- Money is an integer number of USD cents in fields named `*Cents`. Format it only for display.
- `subtotalCents` equals `totalCents`: there is no tax or shipping.
- Order statuses are `CONFIRMED` and `CANCELLED`.
- Order items keep a snapshot of the product name and unit price.
- Stock changes only through conditional updates inside a transaction, in ascending product id order to avoid deadlocks.
- Important invariants also have database constraints.
- No personal data is collected.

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

## Naming

- Files: `kebab-case.ts` with a role suffix (`orders.service.ts`); React components: `PascalCase.tsx`
- Classes, types and components: `PascalCase`; variables and functions: `camelCase`; error codes: `UPPER_SNAKE_CASE`
- Database tables and columns: `snake_case`, mapped to `camelCase` in Prisma
- Tests: `*.spec.ts` (backend unit), `*.integration-spec.ts` (backend with a database), `*.test.ts(x)` (frontend)

## Testing

- Test behaviour, not implementation. Every business rule and bug fix needs a test.
- Database behaviour is tested against real PostgreSQL, never with a mocked Prisma client.
- Integration tests use only `TEST_DATABASE_URL`, whose database name must end with `_test`.
- Required coverage: order creation, insufficient stock, rollback, concurrency, price manipulation, validation, order access.

## Workflow

- Work in agreed stages, with one commit per stage. Do not start the next stage or push without approval.
- Before a commit, run in both applications: `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
