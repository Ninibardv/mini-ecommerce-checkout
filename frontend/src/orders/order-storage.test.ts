import { expect, it } from 'vitest';
import { mug } from '../test-utils';
import {
  readOrderToken,
  readPendingOrder,
  savePendingOrder,
  saveOrderToken,
} from './order-storage';

const pending = {
  idempotencyKey: '00000000-0000-4000-8000-0000000000e1',
  token: 'A'.repeat(43),
  items: [{ productId: mug.id, quantity: 1 }],
  expectedTotalCents: 1299,
};

it('restores a saved pending order', () => {
  savePendingOrder(pending);

  expect(readPendingOrder()).toEqual(pending);
});

it.each([
  ['broken JSON', '{"token":'],
  ['null', 'null'],
  ['a bad key', JSON.stringify({ ...pending, idempotencyKey: 'key' })],
  ['a bad token', JSON.stringify({ ...pending, token: 'token' })],
  ['no items', JSON.stringify({ ...pending, items: [] })],
  [
    'a bad quantity',
    JSON.stringify({ ...pending, items: [{ productId: mug.id, quantity: 0 }] }),
  ],
  ['a bad total', JSON.stringify({ ...pending, expectedTotalCents: '1299' })],
])('ignores a pending order with %s', (_name, saved) => {
  localStorage.setItem('pending-order', saved);

  expect(readPendingOrder()).toBeNull();
});

it('ignores a damaged order token', () => {
  saveOrderToken('order', 'damaged token');

  expect(readOrderToken('order')).toBeNull();
});
