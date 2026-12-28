import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CartLine } from '../cart/cart-line';
import { useCartStore } from '../cart/cart.store';
import {
  clearPendingOrder,
  type PendingOrder,
  readPendingOrder,
  saveOrderToken,
} from '../orders/order-storage';
import { createPendingOrder } from '../orders/pending-order';
import { ApiError, getJson, postJson } from './client';

export interface OrderItem {
  productId: string;
  productName: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
}

export interface Order {
  id: string;
  status: 'CONFIRMED' | 'CANCELLED';
  items: OrderItem[];
  subtotalCents: number;
  totalCents: number;
  createdAt: string;
}

const orderKey = (id: string) => ['orders', id];

export function isRejected(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status < 500;
}

export function useOrder(id: string, token: string) {
  return useQuery({
    queryKey: orderKey(id),
    queryFn: () => fetchOrder(id, token),
    retry: (failures, error) => failures < 1 && !isRejected(error),
  });
}

export function usePlaceOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: placeOrder,
    // Report a lost connection at once instead of waiting for it to return.
    networkMode: 'always',
    onSuccess: (order) => {
      queryClient.setQueryData(orderKey(order.id), order);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useCancelOrder(id: string, token: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => cancelOrder(id, token),
    networkMode: 'always',
    // A read that started earlier must not replace the cancelled order.
    onMutate: () => queryClient.cancelQueries({ queryKey: orderKey(id) }),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKey(id), order);
      void queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

interface PlaceOrderInput {
  lines: CartLine[];
  totalCents: number;
  isFirstAttempt: boolean;
}

async function placeOrder({ lines, totalCents }: PlaceOrderInput) {
  // An order without a known outcome is always finished first. Replacing it
  // would lose the only key and token that can still reach it.
  const pending = readPendingOrder() ?? createPendingOrder(lines, totalCents);

  try {
    const order = await createOrder(pending);
    saveOrderToken(order.id, pending.token);
    if (clearPendingOrder(pending)) {
      useCartStore.getState().removeOrdered(pending.items);
    }
    return order;
  } catch (error) {
    // A rejected request created nothing. After any other failure the order may
    // exist, so everything stays saved for the next attempt.
    if (isRejected(error)) {
      clearPendingOrder(pending);
    }
    throw error;
  }
}

function createOrder({
  idempotencyKey,
  token,
  items,
  expectedTotalCents,
}: PendingOrder): Promise<Order> {
  return postJson(
    '/orders',
    { 'Idempotency-Key': idempotencyKey, ...tokenHeader(token) },
    { items, expectedTotalCents },
  );
}

function fetchOrder(id: string, token: string): Promise<Order> {
  return getJson(orderPath(id), tokenHeader(token));
}

async function cancelOrder(id: string, token: string): Promise<Order> {
  try {
    return await postJson<Order>(`${orderPath(id)}/cancel`, tokenHeader(token));
  } catch (error) {
    // An earlier attempt whose response was lost has already cancelled it.
    if (error instanceof ApiError && error.code === 'ORDER_NOT_CANCELLABLE') {
      return fetchOrder(id, token);
    }
    throw error;
  }
}

function orderPath(id: string): string {
  return `/orders/${encodeURIComponent(id)}`;
}

function tokenHeader(token: string) {
  return { 'X-Order-Token': token };
}
