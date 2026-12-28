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
- An order page opens only from its address. There is no list of past orders.

## Changing the cart after an unconfirmed order

When the response to a create request is lost, the browser cannot know whether the order exists. Repeating the request with the same cart is safe. If the customer changes the cart instead, the next request is a separate order, and the first one may also exist without the customer being able to open or cancel it. The checkout page warns about this before a retry.

## Ordering needs a secure address

The idempotency key is created with `crypto.randomUUID`, which browsers offer only on HTTPS and on `localhost`. Opening the shop over plain HTTP by an IP address shows the catalog and the cart, but orders cannot be placed.
