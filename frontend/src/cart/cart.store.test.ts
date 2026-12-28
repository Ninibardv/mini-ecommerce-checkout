import { describe, expect, it } from 'vitest';
import { lamp, mug } from '../test-utils';
import {
  selectItemCount,
  syncCartBetweenTabs,
  useCartStore,
} from './cart.store';

const cart = () => useCartStore.getState();

const mugLine = { productId: mug.id, quantity: 2, seenPriceCents: 1299 };

async function reloadWith(saved: string) {
  localStorage.setItem('cart', saved);
  await useCartStore.persist.rehydrate();
}

const save = (lines: unknown) =>
  JSON.stringify({ state: { lines }, version: 0 });

it('adds products and counts all units', () => {
  cart().add(mug);
  cart().add(mug);
  cart().add(lamp);

  expect(cart().lines).toEqual([
    mugLine,
    { productId: lamp.id, quantity: 1, seenPriceCents: 3999 },
  ]);
  expect(selectItemCount(cart())).toBe(3);
});

it('changes the quantity of one product and removes another', () => {
  cart().add(mug);
  cart().add(lamp);

  cart().setQuantity(mug.id, 2);
  cart().remove(lamp.id);

  expect(cart().lines).toEqual([mugLine]);
});

describe('after a page reload', () => {
  it('restores the saved cart', async () => {
    cart().add(mug);
    cart().add(mug);
    const saved = localStorage.getItem('cart') ?? '';
    useCartStore.setState({ lines: [] });

    await reloadWith(saved);

    expect(cart().lines).toEqual([mugLine]);
  });

  it.each([
    ['broken JSON', '{"state":'],
    ['null', 'null'],
    ['no lines', JSON.stringify({ state: {}, version: 0 })],
    ['lines that are not a list', save('mug')],
  ])('starts with an empty cart for %s', async (_name, saved) => {
    await reloadWith(saved);

    expect(cart().lines).toEqual([]);

    cart().add(mug);
    expect(cart().lines).toHaveLength(1);
  });

  it('keeps valid lines and drops damaged ones', async () => {
    await reloadWith(
      save([
        null,
        { ...mugLine, productId: 'mug' },
        { ...mugLine, quantity: 0 },
        { ...mugLine, quantity: 1.5 },
        { ...mugLine, quantity: 100 },
        { ...mugLine, quantity: '2' },
        { ...mugLine, seenPriceCents: undefined },
        { ...mugLine, extra: 'field' },
        { ...mugLine, quantity: 5 },
      ]),
    );

    expect(cart().lines).toEqual([mugLine]);
  });
});

it('follows changes made in another tab', () => {
  syncCartBetweenTabs();
  cart().add(mug);

  localStorage.setItem('cart', save([]));
  window.dispatchEvent(new StorageEvent('storage', { key: 'cart' }));

  expect(cart().lines).toEqual([]);
});
