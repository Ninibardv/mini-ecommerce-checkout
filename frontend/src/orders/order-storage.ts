import { MAX_QUANTITY } from '../cart/cart-line';
import { isPositiveInteger, isRecord, UUID_PATTERN } from '../lib/validation';

export interface OrderItemRequest {
  productId: string;
  quantity: number;
}

// Everything needed to repeat a create request exactly.
export interface PendingOrder {
  idempotencyKey: string;
  token: string;
  items: OrderItemRequest[];
  expectedTotalCents: number;
}

const PENDING_KEY = 'pending-order';
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

const listeners = new Set<() => void>();

export function subscribeToPendingOrder(listener: () => void): () => void {
  // The browser sends "storage" events only for changes made in other tabs.
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function readSavedPendingOrder(): string | null {
  return localStorage.getItem(PENDING_KEY);
}

export function readPendingOrder(): PendingOrder | null {
  return parsePendingOrder(readSavedPendingOrder());
}

export function parsePendingOrder(saved: string | null): PendingOrder | null {
  if (!saved) {
    return null;
  }

  try {
    const value: unknown = JSON.parse(saved);
    return isPendingOrder(value) ? value : null;
  } catch {
    return null;
  }
}

export function savePendingOrder(order: PendingOrder): void {
  localStorage.setItem(PENDING_KEY, JSON.stringify(order));
  notify();
}

// Returns false when another tab has already dealt with this order.
export function clearPendingOrder({ idempotencyKey }: PendingOrder): boolean {
  if (readPendingOrder()?.idempotencyKey !== idempotencyKey) {
    return false;
  }
  localStorage.removeItem(PENDING_KEY);
  notify();
  return true;
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function readOrderToken(orderId: string): string | null {
  const token = localStorage.getItem(tokenKey(orderId));
  return token && TOKEN_PATTERN.test(token) ? token : null;
}

export function saveOrderToken(orderId: string, token: string): void {
  localStorage.setItem(tokenKey(orderId), token);
}

// One entry per order, so that two open tabs cannot overwrite each other.
function tokenKey(orderId: string): string {
  return `order-token:${orderId}`;
}

function isPendingOrder(value: unknown): value is PendingOrder {
  return (
    isRecord(value) &&
    typeof value.idempotencyKey === 'string' &&
    UUID_PATTERN.test(value.idempotencyKey) &&
    typeof value.token === 'string' &&
    TOKEN_PATTERN.test(value.token) &&
    isPositiveInteger(value.expectedTotalCents) &&
    Array.isArray(value.items) &&
    value.items.length > 0 &&
    value.items.every(isOrderItemRequest)
  );
}

function isOrderItemRequest(value: unknown): value is OrderItemRequest {
  return (
    isRecord(value) &&
    typeof value.productId === 'string' &&
    UUID_PATTERN.test(value.productId) &&
    isPositiveInteger(value.quantity) &&
    value.quantity <= MAX_QUANTITY
  );
}
