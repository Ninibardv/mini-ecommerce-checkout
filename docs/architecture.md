# Architecture

Two independent applications: a NestJS API in `backend/` and a React single-page application in `frontend/`. They share no code and communicate only over HTTP.

## Structure

| Path                                         | Content                                             |
| -------------------------------------------- | --------------------------------------------------- |
| `backend/src/<feature>/`                     | Module, controller, service and `dto/` of a feature |
| `backend/src/prisma/`, `backend/src/common/` | Database client, shared HTTP error handling         |
| `backend/src/app.setup.ts`                   | Settings shared by the application and its tests    |
| `backend/prisma/`                            | Schema, migrations and seed                         |
| `backend/test/`                              | Integration tests on PostgreSQL                     |
| `frontend/src/api/`                          | HTTP client and query hooks                         |
| `frontend/src/cart/`                         | Cart store and calculations                         |
| `frontend/src/orders/`                       | Saved order tokens and the unconfirmed order        |
| `frontend/src/pages/`, `components/`, `lib/` | Interface and small helpers                         |

## Backend

- Controllers handle HTTP only. Services hold the business rules and use `PrismaService` directly.
- Request bodies are validated by DTO classes, and unknown fields are rejected.
- Errors have the shape `{ statusCode, code, message, details? }` and never contain internal details.
- The database is the only source of prices and stock.
- Money is an integer number of USD cents, in fields named `*Cents`.
- Stock changes only through conditional updates inside a transaction, in ascending product id order, which avoids deadlocks.
- Order items keep a copy of the product name and unit price.
- Important rules also have database constraints.
- Raw SQL is always parameterized.

## Creating an order

`POST /api/orders` needs an `Idempotency-Key` header with a UUID. One transaction does everything, in this order:

1. Take an advisory lock for the key, so that simultaneous repeats wait for each other.
2. Look for an order with this key. If the items, total and token match, return it. Otherwise answer `409 IDEMPOTENCY_KEY_REUSED`.
3. Reduce the stock.
4. Compare the calculated total with the one the customer saw.
5. Save the order.

A failed attempt rolls back and does not use up the key. Repeating the request for a cancelled order returns that cancelled order.

Cancelling changes the status and returns the stock in one transaction. A second cancellation returns `409 ORDER_NOT_CANCELLABLE`.

## Access to an order

- The browser creates a token of 32 random bytes before the first create request, so a lost response cannot lose it.
- The token is sent only in the `X-Order-Token` header. The database stores its SHA-256 hash, and hashes are compared with `timingSafeEqual`.
- The token and its hash never appear in logs, error responses or URLs.
- Without a token the answer is `401`. A malformed or wrong token gives the same `404` as an order that does not exist.

## Frontend

- TanStack Query holds server data and Zustand holds the cart.
- The cart stores product ids, quantities and the last price the customer saw. That price is used only to report a change.
- `buildCart` is the only place that calculates totals, always from current API prices.
- The cart never changes a chosen quantity by itself. It reports the problem and lets the customer decide.
- Data from `localStorage` is validated before use.
- Categories are a presentation detail in `frontend/src/lib/categories.ts`.
- Design tokens are in the `@theme` block of `frontend/src/index.css`.

### Lost responses

The browser saves the key, token, items and total before it sends a create request. If they cannot be saved, nothing is sent.

- The outcome is known only after a success or an error response below 500 with an error code. Until then the request stays saved, also after a reload, and a retry repeats it exactly.
- A changed cart has to wait until the saved request is finished.
- A completed order takes only its own units out of the cart, once, even with several open tabs.
