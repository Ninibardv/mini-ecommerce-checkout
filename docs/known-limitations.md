# Known limitations

## Requests can fail when the database is overloaded

Each API process uses a pool of 10 database connections. Creating or cancelling an order holds one connection for the whole transaction, including the time spent waiting for locks.

- If no connection becomes free within 5 seconds, or a transaction takes longer than 10 seconds, the request returns `500 INTERNAL_SERVER_ERROR`.
- The transaction is rolled back, so stock and orders stay consistent.
- Repeating a create request with the same `Idempotency-Key`, token and cart is safe.
- After a failed cancel request, repeating it is also safe. If the first attempt did succeed, the second returns `409 ORDER_NOT_CANCELLABLE` and stock does not change.

The final review will decide whether this case needs a separate `503` response or different limits.

## Dependency vulnerabilities

`npm audit` reports vulnerabilities in backend tooling. The list, the possible impact and the remaining checks are in [dependency-audit.md](dependency-audit.md).

## Guest access to orders

There are no user accounts. The browser keeps the order token in `localStorage`:

- Clearing browser data or switching devices permanently removes access to the order.
- A cross-site scripting vulnerability in the frontend would expose the token.
