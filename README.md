# Mini E-commerce Checkout

A small shop, Deskform, where a customer browses products, fills a cart, places an order and can cancel it. No account or payment is involved.

The focus is on what can go wrong in a checkout: two customers buying the last item, a changed price, a double click and a lost connection.

![Catalog](docs/screenshots/desktop-catalog.jpg)

| Cart                                       | Order                                        |
| ------------------------------------------ | -------------------------------------------- |
| ![Cart](docs/screenshots/desktop-cart.jpg) | ![Order](docs/screenshots/desktop-order.jpg) |

<p>
  <img src="docs/screenshots/mobile-catalog.jpg" alt="Catalog on a phone" width="240">
  <img src="docs/screenshots/mobile-cart.jpg" alt="Cart on a phone" width="240">
  <img src="docs/screenshots/mobile-order.jpg" alt="Order on a phone" width="240">
</p>

## Requirements covered

- **Core:** product catalog, adding and removing cart items, quantities, subtotal and total, order creation, orders and items saved in PostgreSQL
- **Bonus:** stock levels, no overselling, order statuses, concurrent purchases, database transactions, prices calculated on the server

[Requirements traceability](docs/requirements-traceability.md) lists the code, tests and a manual check for each one.

## Run with Docker

Requires Docker with Compose.

```sh
git clone https://github.com/Ninibardv/mini-ecommerce-checkout.git
cd mini-ecommerce-checkout
docker compose up --build
```

Open <http://localhost:8080>.

Compose starts PostgreSQL, applies the migrations and adds the products, then starts the API and the web server, each after the previous one is ready. Orders are kept in a volume between runs.

- Stop: `docker compose down`
- Stop and delete all data: `docker compose down --volumes`
- If a port is taken: `WEB_PORT=8081 DB_PORT=5433 docker compose up --build`

If Compose is installed as a separate program, use `docker-compose` instead of `docker compose`.

## Run without Docker

Requires Node.js 22.12 or newer (`.nvmrc` has the exact version used) and PostgreSQL 17. If only PostgreSQL should run in Docker, start it with `docker compose up -d --wait db`.

API, on port 3000:

```sh
cd backend
cp .env.example .env
npm ci
npm run db:deploy
npm run db:seed
npm run dev
```

Web application, in a second terminal:

```sh
cd frontend
npm ci
npm run dev
```

Open <http://localhost:5173>. The development server forwards `/api` to port 3000.

### Environment variables

Read by the backend from the environment or from `backend/.env`. The example values match the PostgreSQL container.

| Variable            | Purpose                                                |
| ------------------- | ------------------------------------------------------ |
| `DATABASE_URL`      | PostgreSQL connection                                  |
| `TEST_DATABASE_URL` | Database for the tests. Its name must end with `_test` |
| `PORT`              | API port, 3000 by default                              |

The frontend needs none. `WEB_PORT` (8080) and `DB_PORT` (5432) change the ports that Compose publishes.

### Migrations and seed

Run in `backend/`:

| Command              | Purpose                                                               |
| -------------------- | --------------------------------------------------------------------- |
| `npm run db:deploy`  | Applies the existing migrations                                       |
| `npm run db:migrate` | Creates a migration after a change in `prisma/schema.prisma`          |
| `npm run db:seed`    | Adds the eight products. Existing products keep their price and stock |

## Tests

The backend tests need PostgreSQL and `backend/.env`. They create and migrate the test database themselves.

```sh
cd backend && npm test     # unit tests, and integration tests on PostgreSQL
cd frontend && npm test    # cart logic and pages in jsdom
```

Both applications also have `format:check`, `lint`, `typecheck` and `build` scripts. GitHub Actions runs all of them, plus the migrations, the seed and a start of the Docker setup, on every push to `main` and every pull request.

## Features

- Catalog with categories and stock levels
- Choice of quantity in the catalog, limited by the stock and the cart
- Cart with quantities, subtotal and total, kept after a page reload
- Notices when a price or the stock changed since a product was added
- Order creation, confirmation page and cancellation that returns the stock
- Safe retry after a lost connection
- Responsive layout, full keyboard support, and loading, empty and error states

## Technology

| Part           | Tools                                                   |
| -------------- | ------------------------------------------------------- |
| Backend        | NestJS 11, Prisma 7, PostgreSQL 17                      |
| Frontend       | React 19, Vite, Tailwind CSS 4, Zustand, TanStack Query |
| Tests          | Jest and Supertest, Vitest and React Testing Library    |
| Infrastructure | Docker Compose, nginx, GitHub Actions                   |

Both applications use TypeScript in strict mode.

## Architecture

```text
Browser ── nginx ─┬─ static files
                  └─ /api ── NestJS ── PostgreSQL
```

- **Backend:** controllers handle HTTP, services hold the business rules and use Prisma directly. A repository layer would only repeat Prisma's API here.
- **Frontend:** TanStack Query holds server data and Zustand holds the cart. Totals are calculated in one place, `buildCart`, always from current API prices.
- **Data:** orders keep a copy of the product name and price, so later product changes do not alter them. Money is an integer number of cents.

More detail: [architecture](docs/architecture.md).

## API

All routes start with `/api`. Errors have the shape `{ statusCode, code, message, details? }`.

| Route                     | Headers                            | Result                                                           |
| ------------------------- | ---------------------------------- | ---------------------------------------------------------------- |
| `GET /products`           |                                    | `200` with all products                                          |
| `POST /orders`            | `Idempotency-Key`, `X-Order-Token` | `201` with the order; `409` for stock, price or key conflicts    |
| `GET /orders/:id`         | `X-Order-Token`                    | `200` with the order; `401` without a token; `404` otherwise     |
| `POST /orders/:id/cancel` | `X-Order-Token`                    | `200` with the cancelled order; `409` if it is already cancelled |

Example request body for `POST /orders`:

```json
{
  "items": [
    { "productId": "6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0002", "quantity": 2 }
  ],
  "expectedTotalCents": 13800
}
```

`Idempotency-Key` is a UUID. `X-Order-Token` is 32 random bytes in base64url, 43 characters.

## Technical decisions

**Stock and concurrency.** Stock is reduced with one conditional update, `stock = stock - n where stock >= n`, so two customers cannot buy the same last item. Products are always updated in id order, which avoids deadlocks. Database constraints also forbid negative stock.

**Transactions.** Stock and order change together. If any product is missing or short, everything is rolled back. Cancelling changes the status and returns the stock in the same way, only once.

**Prices.** The server calculates every total from the database. The client sends only the total the customer saw. If it differs, the order is refused, so nobody pays an unexpected price.

**Idempotency.** The browser saves a key and the full request before sending it. After a lost response it repeats exactly that request, and the API returns the order that already exists. A PostgreSQL advisory lock per key makes simultaneous repeats wait for each other. The saved request is kept until the outcome is known, even if the cart changes meanwhile.

**Order access without accounts.** The browser creates a random token for each order and sends it only in a header, so it does not appear in URLs. The database stores only its SHA-256 hash. A wrong token and an unknown order give the same `404`.

**Browser storage.** Cart, tokens and the unconfirmed request are in `localStorage`. This keeps the project simple, but a script injected into the page could read the tokens. The web server therefore sends a Content Security Policy that blocks foreign scripts, and the page loads nothing from other sites.

**Images.** The API image has no development tools and no Prisma CLI. Migrations run from a separate image that exits when it is done.

## Known limitations

- An order opens only from its address, in the browser that placed it. Clearing the browser data removes access.
- Orders can be placed only over HTTPS or on `localhost`, because browsers restrict `crypto.randomUUID`.
- There is no rate limiting, so a script could order the whole stock.
- Under heavy load, a request that waits too long for the database fails with `500`. It is rolled back and safe to repeat.
- Categories are assigned in the frontend, since the API has no category field.
- `npm audit` reports 19 moderate entries, all in development tools.

Details: [known limitations](docs/known-limitations.md), [dependency audit](docs/dependency-audit.md), [image credits](docs/image-credits.md).
