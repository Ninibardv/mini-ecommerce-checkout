# Known limitations

## Requests can fail when the database is overloaded

Each API process uses a pool of 10 database connections. Creating or cancelling an order holds one connection for the whole transaction, including the time spent waiting for locks.

- If no connection becomes free within 5 seconds, or a transaction takes longer than 10 seconds, the request returns `500 INTERNAL_SERVER_ERROR`.
- The transaction is rolled back, so stock and orders stay consistent.
- Repeating a create request with the same `Idempotency-Key`, token and cart is safe.
- After a failed cancel request, repeating it is also safe. If the first attempt did succeed, the second returns `409 ORDER_NOT_CANCELLABLE` and stock does not change.

The response stays a general `500`: the client treats every response of 500 or above the same way, by keeping the request and offering a safe retry.

## There is no rate limiting

Anyone can send any number of requests, and an order needs no account or payment. A script could therefore order the whole stock and never cancel, which makes every product unavailable, or slow the API down with many requests.

Totals, stock and other customers' orders stay correct and protected. A public deployment would need request limits, for example in nginx, and unpaid orders that expire.

## Dependency vulnerabilities

Production dependencies have no known vulnerabilities. `npm audit` still reports 19 moderate entries in backend development tools, explained in [dependency-audit.md](dependency-audit.md).

## Guest access to orders

There are no user accounts. The browser keeps the order token in `localStorage`:

- Clearing browser data or switching devices permanently removes access to the order.
- A cross-site scripting vulnerability in the frontend would expose the token.
- If the browser blocks `localStorage`, the catalog works, but the cart, checkout and order pages show an explanation instead. No order is sent unless its key and token were saved first.
- An order page opens only from its address. There is no list of past orders.

## An unconfirmed order has to be finished first

When the response to a create request is lost, the browser cannot know whether the order exists. It keeps the request with its key and token, and the customer finishes it before placing another order, even if the cart has changed.

- Finishing repeats the original request. If that request never reached the API, the order is created now. The customer can cancel it on the next page.
- If the customer clears the browser data before finishing, an order that was created can no longer be opened or cancelled.

## Ordering needs a secure address

The idempotency key is created with `crypto.randomUUID`, which browsers offer only on HTTPS and on `localhost`. Opening the shop over plain HTTP by an IP address shows the catalog and the cart, but orders cannot be placed.
