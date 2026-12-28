import { expect, it } from 'vitest';
import { lamp, mug } from '../test-utils';
import { buildCart, getMaxQuantity } from './build-cart';

const line = (productId: string, quantity: number, seenPriceCents: number) => ({
  productId,
  quantity,
  seenPriceCents,
});

it('calculates line totals, the subtotal and the total in cents', () => {
  const cart = buildCart(
    [line(mug.id, 3, 1299), line(lamp.id, 2, 3999)],
    [mug, lamp],
  );

  expect(cart.items.map((item) => item.lineTotalCents)).toEqual([3897, 7998]);
  expect(cart).toMatchObject({
    availableCount: 5,
    unavailableCount: 0,
    subtotalCents: 11895,
    totalCents: 11895,
  });
});

it('uses the current price and reports that it changed', () => {
  const cart = buildCart([line(mug.id, 2, 1)], [mug]);

  expect(cart.items[0]?.priceChanged).toBe(true);
  expect(cart.totalCents).toBe(2598);
});

it('reports a quantity above the stock without changing it', () => {
  const cart = buildCart([line(mug.id, 4, 1299)], [mug]);

  expect(cart.items[0]).toMatchObject({
    exceedsStock: true,
    line: { quantity: 4 },
  });
});

it('leaves products that are no longer sold out of the total', () => {
  const missing = line(lamp.id, 2, 3999);

  const cart = buildCart([line(mug.id, 1, 1299), missing], [mug]);

  expect(cart.missingLines).toEqual([missing]);
  expect(cart).toMatchObject({
    availableCount: 1,
    unavailableCount: 2,
    totalCents: 1299,
  });
});

it('leaves products that are out of stock out of the total', () => {
  const cart = buildCart(
    [line(mug.id, 1, 1299), line(lamp.id, 2, 3999)],
    [mug, { ...lamp, stock: 0 }],
  );

  expect(cart.items[1]).toMatchObject({
    isOutOfStock: true,
    exceedsStock: false,
  });
  expect(cart).toMatchObject({
    availableCount: 1,
    unavailableCount: 2,
    totalCents: 1299,
  });
});

it('limits the quantity by stock and by the API maximum', () => {
  expect(getMaxQuantity(mug)).toBe(3);
  expect(getMaxQuantity({ ...mug, stock: 500 })).toBe(99);
});
