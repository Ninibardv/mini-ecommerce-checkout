import { useMemo, useSyncExternalStore } from 'react';
import type { CartLine } from '../cart/cart-line';
import {
  parsePendingOrder,
  type PendingOrder,
  readSavedPendingOrder,
  savePendingOrder,
  subscribeToPendingOrder,
} from './order-storage';

// An order that was sent, or is being sent, and has no known outcome yet.
export function usePendingOrder(): PendingOrder | null {
  const saved = useSyncExternalStore(
    subscribeToPendingOrder,
    readSavedPendingOrder,
  );
  return useMemo(() => parsePendingOrder(saved), [saved]);
}

export function createPendingOrder(
  lines: CartLine[],
  totalCents: number,
): PendingOrder {
  const order: PendingOrder = {
    idempotencyKey: crypto.randomUUID(),
    token: createToken(),
    items: lines.map(({ productId, quantity }) => ({ productId, quantity })),
    expectedTotalCents: totalCents,
  };
  savePendingOrder(order);
  return order;
}

// 32 random bytes as base64url without padding.
function createToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}
