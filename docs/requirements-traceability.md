# Requirements traceability

Every requirement of the assignment, where it is implemented and how to check it. Each status was confirmed in the code, by the listed tests, and in a browser with PostgreSQL on 2026-12-29.

| Group      | Implemented | Partial | Missing |
| ---------- | ----------- | ------- | ------- |
| Core       | 6 of 6      | 0       | 0       |
| Bonus      | 6 of 6      | 0       | 0       |
| Submission | 6 of 6      | 0       | 0       |

The manual checks assume the project runs with Docker at <http://localhost:8080>, as described in the [README](../README.md). To look at the database:

```sh
docker compose exec db psql -U checkout -d checkout
```

Test files are in `backend/test/`, or next to the code in `frontend/src/`.

## Core requirements

### 1. Browse a product catalog: Implemented

- **Code:** `backend/src/products/`, `frontend/src/pages/CatalogPage.tsx`, `frontend/src/api/products.ts`
- **API and data:** `GET /api/products`, table `products`
- **Tests:** `products.integration-spec.ts` (public fields, sorting, empty list); `CatalogPage.test.tsx` (products, categories, error with retry, empty state)
- **Manual check:** open the shop. Eight products have a name, description, price and availability. Choose a category.
- **Limitations:** no search or pagination. Categories exist only in the frontend.

### 2. Add and remove items from a shopping cart: Implemented

- **Code:** `frontend/src/cart/cart.store.ts`, `AddToCart.tsx` and `CartItemRow.tsx` in `frontend/src/components/`, `frontend/src/pages/CartPage.tsx`
- **API and data:** none. The cart is in `localStorage` and is validated when it is read.
- **Tests:** `cart.store.test.ts` (add, remove, reload, damaged data, another tab); `CartPage.test.tsx` ("removes a product…", "clears the cart…")
- **Manual check:** add two products, open the cart, remove one, reload the page. The other product is still there.
- **Limitations:** the cart belongs to one browser.

### 3. Update item quantities: Implemented

- **Code:** `QuantityInput.tsx` and `AddToCart.tsx` in `frontend/src/components/`, `setQuantity` in `cart.store.ts`, `getMaxQuantity` in `build-cart.ts`
- **Tests:** `CartPage.test.tsx` ("changes the quantity between one and the available stock"); `CatalogPage.test.tsx` ("quantity in the catalog"); `build-cart.test.ts` ("limits the quantity by stock and by the API maximum")
- **Manual check:** use the plus and minus buttons in the cart. Minus stops at 1 and plus stops at the available stock. In the catalog, choose 2 and then "Add to cart": the cart has two units.
- **Limitations:** at most 99 units of one product. The quantity cannot be typed.

### 4. Calculate the subtotal and total: Implemented

- **Code:** `frontend/src/cart/build-cart.ts` for display, `backend/src/orders/order-totals.ts` for the order
- **API and data:** `orders.subtotal_cents`, `orders.total_cents`
- **Tests:** `build-cart.test.ts`, `backend/src/orders/order-totals.spec.ts`, `CartPage.test.tsx` ("shows unit prices, line totals, the subtotal and the total")
- **Manual check:** put two Wireless Mouse and one Desk Mat in the cart. The subtotal and total are $183.00.
- **Limitations:** both values are always equal, because there is no tax or shipping.

### 5. Create an order: Implemented

- **Code:** `create` in `backend/src/orders/orders.service.ts`, `frontend/src/pages/CheckoutPage.tsx`, `frontend/src/api/orders.ts`
- **API and data:** `POST /api/orders`, then `GET /api/orders/:id` for the confirmation page
- **Tests:** `create-order.integration-spec.ts`, `read-order.integration-spec.ts`, `CheckoutPage.test.tsx`, `OrderPage.test.tsx`
- **Manual check:** choose "Continue to checkout", then "Place order". The confirmation page shows the number, status, items and total.
- **Limitations:** there are no accounts, payments or delivery details. An order opens only in the browser that placed it. Orders need HTTPS or `localhost`.

### 6. Persist orders and order items in a database: Implemented

- **Code:** `backend/prisma/schema.prisma`, `backend/prisma/migrations/`
- **API and data:** tables `orders` and `order_items`, with foreign keys and check constraints. Items keep the product name and price at the time of the order.
- **Tests:** `create-order.integration-spec.ts` ("creates an order with database prices and reduces stock"); `database-constraints.integration-spec.ts`; `read-order.integration-spec.ts` ("returns the order as it was bought")
- **Manual check:** place an order, then run:

  ```sql
  SELECT o.id, o.status, o.total_cents, i.product_name, i.quantity, i.unit_price_cents
  FROM orders o JOIN order_items i ON i.order_id = o.id;
  ```

  Run `docker compose down` and `docker compose up`. The order is still there.

## Bonus requirements

### 1. Handle inventory availability: Implemented

- **Code:** `reserveStock` in `orders.service.ts`; `ProductAvailability.tsx` and `CartNotice.tsx` in `frontend/src/components/`
- **API and data:** `products.stock`
- **Tests:** `CatalogPage.test.tsx` ("does not add a product that is out of stock"); `CartPage.test.tsx` ("reports lower stock…", "reports a product that is out of stock"); `cancel-order.integration-spec.ts` ("cancels the order and returns the stock of every product")
- **Manual check:** USB-C Hub is unavailable and Wireless Charger shows "Only 1 left".
- **Limitations:** a product in a cart is not reserved. Stock is taken when the order is created.

### 2. Prevent purchasing more items than are available: Implemented

- **Code:** `reserveStock` reduces stock only where `stock >= quantity`. The constraint `products_stock_check` forbids negative stock.
- **API and data:** `409 INSUFFICIENT_STOCK` with the available quantity
- **Tests:** `create-order.integration-spec.ts` ("keeps all stock when a later product is short"); `database-constraints.integration-spec.ts`; `CheckoutPage.test.tsx` (rejection with `INSUFFICIENT_STOCK`)
- **Manual check:** open checkout with a Wireless Charger, set its stock to 0 in the database, then place the order. It is refused and nothing is saved.

### 3. Implement order statuses: Implemented

- **Code:** `cancel` in `orders.service.ts`, `frontend/src/components/CancelOrder.tsx`
- **API and data:** enum `OrderStatus` (`CONFIRMED`, `CANCELLED`), `POST /api/orders/:id/cancel`
- **Tests:** `cancel-order.integration-spec.ts` (stock returned once, repeat, rollback, access); `OrderPage.test.tsx` ("cancels the order only after a confirmation")
- **Manual check:** cancel an order on its page. The status changes and the stock returns to its previous value.
- **Limitations:** two statuses only, because there is no payment or delivery.

### 4. Handle concurrent purchases: Implemented

- **Code:** conditional updates in product id order in `orders.service.ts`; an advisory lock per `Idempotency-Key`
- **API and data:** unique index on `orders.idempotency_key`
- **Tests:** `order-concurrency.integration-spec.ts` ("sells exactly the available stock to parallel buyers", "does not deadlock when carts list products in opposite order", "creates one order for parallel requests with one key"); `cancel-order.integration-spec.ts` ("keeps stock exact while orders are created and cancelled")
- **Manual check:** open checkout with the last Wireless Charger in a normal and a private window. Place both orders. One succeeds and the other reports missing stock.
- **Limitations:** a request that waits too long for a database connection fails with `500`. It is rolled back and safe to repeat.

### 5. Use database transactions appropriately: Implemented

- **Code:** `$transaction` in `create` and `cancel` in `orders.service.ts`
- **Tests:** the "rollback" group in `create-order.integration-spec.ts`; `cancel-order.integration-spec.ts` ("rolls back the status and all stock when a later step fails")
- **Manual check:** order a product that is available together with one that is not, using the API example in the README. The stock of the first product does not change.

### 6. Calculate and validate prices on the server: Implemented

- **Code:** `reserveStock` reads prices from the database, and `assertExpectedTotal` compares the result with the total the customer saw. `CreateOrderDto` rejects price fields.
- **API and data:** `409 PRICE_CHANGED`, `400 VALIDATION_ERROR`. Every item must be a complete object of the right type, checked before any database work.
- **Tests:** `create-order.integration-spec.ts` ("keeps all stock when the client sends a manipulated total", "rejects a total that became outdated after a price change", "rejects a client unit price")
- **Manual check:** open checkout, change `price_cents` of the product in the database, then place the order. It is refused until the new price is accepted in the cart.

## Submission requirements

| Requirement                      | Status      | Where                                                                                                                   | How to check                                                                        |
| -------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Complete source code in Git      | Implemented | `backend/`, `frontend/`                                                                                                 | Clone the repository                                                                |
| README with setup instructions   | Implemented | [README.md](../README.md)                                                                                               | Follow it on a clean clone                                                          |
| Tests                            | Implemented | 91 backend and 81 frontend tests, run by [GitHub Actions](https://github.com/Ninibardv/mini-ecommerce-checkout/actions) | `npm test` in both applications                                                     |
| Necessary database migrations    | Implemented | `backend/prisma/migrations/`                                                                                            | `npm run db:deploy` on an empty database                                            |
| Instructions for running locally | Implemented | README, with and without Docker                                                                                         | Follow either section                                                               |
| Repository access                | Implemented | Public repository on GitHub                                                                                             | Open <https://github.com/Ninibardv/mini-ecommerce-checkout> without being signed in |

**Limitations:** the browser checks were done with local scripts that are not in the repository, so CI has no browser test. It does start the complete Docker setup and check the pages, the API and the headers.

Other limitations are in [known-limitations.md](known-limitations.md).
