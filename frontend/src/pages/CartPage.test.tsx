import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Product } from '../api/products';
import { useCartStore } from '../cart/cart.store';
import { lamp, mockProducts, mug, renderApp } from '../test-utils';

const click = (name: string) =>
  userEvent.click(screen.getByRole('button', { name }));

const summary = () => screen.findByRole('region', { name: 'Order summary' });

it('invites the customer to browse when the cart is empty', async () => {
  mockProducts([mug]);
  renderApp('/cart');

  expect(screen.getByText('Your cart is empty.')).toBeVisible();
  await userEvent.click(screen.getByRole('link', { name: 'Browse products' }));

  expect(await screen.findByRole('article')).toBeVisible();
});

describe('with products', () => {
  beforeEach(() => {
    mockProducts([mug, lamp]);
    useCartStore.getState().add(mug);
    useCartStore.getState().add(lamp);
  });

  it('shows unit prices, line totals, the subtotal and the total', async () => {
    useCartStore.getState().setQuantity(mug.id, 2);
    renderApp('/cart');

    expect(await summary()).toHaveTextContent(
      'Subtotal (3 items)$65.97Total$65.97',
    );
    const [mugRow] = within(
      screen.getByRole('list', { name: 'Cart items' }),
    ).getAllByRole('listitem');
    expect(mugRow).toHaveTextContent('$25.98');
    expect(mugRow).toHaveTextContent('$12.99 each');
  });

  it('changes the quantity between one and the available stock', async () => {
    renderApp('/cart');
    await summary();
    const decrease = screen.getByRole('button', {
      name: 'Decrease quantity of Mug',
    });
    const increase = screen.getByRole('button', {
      name: 'Increase quantity of Mug',
    });
    expect(decrease).toHaveAttribute('aria-disabled', 'true');

    for (let press = 0; press < 5; press++) await userEvent.click(increase);

    expect(increase).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getByRole('group', { name: 'Quantity of Mug' }),
    ).toHaveTextContent('3');
    expect(await summary()).toHaveTextContent('Total$78.96');

    await userEvent.click(decrease);
    expect(await summary()).toHaveTextContent('Total$65.97');
  });

  it('removes a product and keeps keyboard focus on the page', async () => {
    renderApp('/cart');
    await summary();

    await click('Remove Mug');

    expect(
      screen.queryByRole('heading', { name: 'Mug' }),
    ).not.toBeInTheDocument();
    expect(await summary()).toHaveTextContent('Total$39.99');
    expect(screen.getByRole('heading', { name: 'Cart' })).toHaveFocus();
  });

  it('clears the cart and keeps keyboard focus on the page', async () => {
    renderApp('/cart');
    await summary();

    await click('Clear cart');

    expect(screen.getByText('Your cart is empty.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Clear cart' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Cart' })).toHaveFocus();
    expect(useCartStore.getState().lines).toEqual([]);
  });

  it('shows the cart as the current order step', async () => {
    renderApp('/cart');
    await summary();

    const [step] = screen.getAllByRole('listitem', { current: 'step' });
    expect(step).toHaveTextContent('Cart');
  });
});

describe('when the catalog changed after the product was added', () => {
  const openCart = async (current: Product[]) => {
    useCartStore.getState().add(mug);
    useCartStore.getState().setQuantity(mug.id, 3);
    mockProducts(current);
    renderApp('/cart');
    await summary();
  };

  it('reports a new price until the customer accepts it', async () => {
    await openCart([{ ...mug, priceCents: 1500 }]);
    const notice = 'The price changed from $12.99 to $15.00.';

    expect(screen.getByText(notice)).toBeVisible();
    expect(await summary()).toHaveTextContent('Total$45.00');

    await click('Accept new price Mug');
    expect(screen.queryByText(notice)).not.toBeInTheDocument();
  });

  it('reports lower stock and changes the quantity only on request', async () => {
    await openCart([{ ...mug, stock: 1 }]);

    expect(screen.getByText('Only 1 left, but your cart has 3.')).toBeVisible();
    expect(useCartStore.getState().lines[0]?.quantity).toBe(3);

    await click('Change to 1 Mug');
    expect(useCartStore.getState().lines[0]?.quantity).toBe(1);
    expect(screen.queryByText(/Only 1 left/)).not.toBeInTheDocument();
  });

  it('reports a product that is out of stock', async () => {
    await openCart([{ ...mug, stock: 0 }]);

    expect(screen.getByText(/This product is out of stock/)).toBeVisible();
    expect(useCartStore.getState().lines[0]?.quantity).toBe(3);
    expect(screen.getByRole('link', { name: 'Cart 3 items' })).toBeVisible();
    expect(await summary()).toHaveTextContent(
      'Subtotal (0 items)$0.00Unavailable (3 items)Not includedTotal$0.00',
    );
  });

  it('reports a product that is no longer sold', async () => {
    await openCart([lamp]);

    expect(screen.getByText('This product is no longer sold')).toBeVisible();
    expect(await summary()).toHaveTextContent(
      'Subtotal (0 items)$0.00Unavailable (3 items)Not includedTotal$0.00',
    );

    await click('Remove product that is no longer sold');
    expect(screen.getByText('Your cart is empty.')).toBeVisible();
  });
});
