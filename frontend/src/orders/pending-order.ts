import type { CartLine } from '../cart/cart-line';
import {
  type PendingOrder,
  readPendingOrder,
  savePendingOrder,
} from './order-storage';

// A saved order for the same products is one whose outcome is still unknown.
export function findUnconfirmedOrder(lines: CartLine[]): PendingOrder | null {
  const saved = readPendingOrder();
  return saved && hasSameItems(saved, lines) ? saved : null;
}

// Repeats the unconfirmed order, even if prices changed since then: the backend
// recognises only an identical request and then returns the existing order.
export function preparePendingOrder(
  lines: CartLine[],
  totalCents: number,
): PendingOrder {
  const unconfirmed = findUnconfirmedOrder(lines);
  if (unconfirmed) {
    return unconfirmed;
  }

  const order: PendingOrder = {
    idempotencyKey: crypto.randomUUID(),
    token: createToken(),
    items: lines.map(({ productId, quantity }) => ({ productId, quantity })),
    expectedTotalCents: totalCents,
  };
  savePendingOrder(order);
  return order;
}

function hasSameItems({ items }: PendingOrder, lines: CartLine[]): boolean {
  const quantities = new Map(
    items.map(({ productId, quantity }) => [productId, quantity]),
  );
  return (
    items.length === lines.length &&
    lines.every((line) => quantities.get(line.productId) === line.quantity)
  );
}

// 32 random bytes as base64url without padding.
function createToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}
