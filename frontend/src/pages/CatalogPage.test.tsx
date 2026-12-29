import { onlineManager } from '@tanstack/react-query';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useCartStore } from '../cart/cart.store';
import { lamp, mockProducts, mug, renderApp } from '../test-utils';

const addMugButton = () =>
  screen.findByRole('button', { name: 'Add to cart Mug' });

it('shows products from the API', async () => {
  const fetchMock = mockProducts([mug, lamp]);
  renderApp('/');

  expect(screen.getByRole('status')).toHaveTextContent('Loading products');
  const [card] = await screen.findAllByRole('article');

  expect(fetchMock).toHaveBeenCalledWith('/api/products', expect.anything());
  expect(screen.getAllByRole('article')).toHaveLength(2);
  expect(card).toHaveTextContent('Featured product');
  expect(screen.getAllByText('Featured product')).toHaveLength(1);
  expect(card).toHaveTextContent('A stoneware mug.');
  expect(card).toHaveTextContent('$12.99');
  expect(card).toHaveTextContent('Only 3 left');
  expect(screen.getByRole('img', { name: 'Mug' })).toHaveAttribute(
    'src',
    '/products/mug.jpg',
  );
  expect(screen.queryByText('Loading products')).not.toBeInTheDocument();
});

it('shows an error and loads the products after a retry', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response(null, { status: 500 }))),
  );
  renderApp('/');

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Products could not be loaded',
  );

  mockProducts([mug]);
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

  expect(await screen.findByRole('article')).toBeInTheDocument();
});

it('shows an error without a connection and recovers when it returns', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
  );
  onlineManager.setOnline(false);
  try {
    renderApp('/');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Products could not be loaded',
    );
    mockProducts([mug]);
  } finally {
    act(() => onlineManager.setOnline(true));
  }

  expect(await screen.findByRole('article')).toBeInTheDocument();
});

it('shows an empty state', async () => {
  mockProducts([]);
  renderApp('/');

  expect(await screen.findByText('No products yet')).toBeInTheDocument();
});

it('adds a product with the keyboard and updates the cart count', async () => {
  mockProducts([mug]);
  renderApp('/');
  const button = await addMugButton();

  button.focus();
  await userEvent.keyboard('{Enter}{Enter}');

  expect(screen.getByRole('link', { name: 'Cart 2 items' })).toBeVisible();
  expect(
    within(screen.getByRole('article')).getByText('2 in cart'),
  ).toBeVisible();
});

it('does not add more than the available stock', async () => {
  mockProducts([mug]);
  renderApp('/');
  const button = await addMugButton();

  for (let click = 0; click < 5; click++) {
    await userEvent.click(button);
  }

  expect(button).toHaveAttribute('aria-disabled', 'true');
  expect(button).toHaveTextContent('No more available');
  expect(button).toHaveFocus();
  expect(screen.getByRole('link', { name: 'Cart 3 items' })).toBeVisible();
});

describe('quantity in the catalog', () => {
  const button = (name: string) => screen.getByRole('button', { name });
  const increase = () => button('Increase quantity of Mug');
  const quantity = () =>
    within(screen.getByRole('group', { name: 'Quantity of Mug' })).getByText(
      /^\d+$/,
    ).textContent;

  // The first product is the featured one and the others are cards.
  it.each([
    ['the featured product', [mug, lamp]],
    ['a product card', [lamp, mug]],
  ])('adds the chosen quantity of %s', async (_name, products) => {
    mockProducts(products);
    renderApp('/');
    const add = await addMugButton();
    expect(quantity()).toBe('1');
    expect(button('Decrease quantity of Mug')).toHaveAttribute(
      'aria-disabled',
      'true',
    );

    await userEvent.click(increase());
    expect(quantity()).toBe('2');
    expect(useCartStore.getState().lines).toEqual([]);

    await userEvent.click(add);
    expect(useCartStore.getState().lines).toMatchObject([
      { productId: mug.id, quantity: 2 },
    ]);
    expect(screen.getByRole('link', { name: 'Cart 2 items' })).toBeVisible();
    expect(quantity()).toBe('1');
  });

  it('counts the units already in the cart against the stock', async () => {
    useCartStore.getState().add(mug);
    mockProducts([mug]);
    renderApp('/');
    const add = await addMugButton();

    await userEvent.click(increase());
    await userEvent.click(increase());
    expect(quantity()).toBe('2');
    expect(increase()).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(add);
    await userEvent.click(add);
    expect(useCartStore.getState().lines).toMatchObject([{ quantity: 3 }]);
    expect(add).toHaveTextContent('No more available');
  });

  it('lowers the chosen quantity when the cart leaves less stock', async () => {
    mockProducts([mug]);
    renderApp('/');
    const add = await addMugButton();
    await userEvent.click(increase());
    await userEvent.click(increase());
    expect(quantity()).toBe('3');

    act(() => useCartStore.getState().add(mug, 2));
    expect(quantity()).toBe('1');

    await userEvent.click(add);
    expect(useCartStore.getState().lines).toMatchObject([{ quantity: 3 }]);
  });
});

it('does not add a product that is out of stock', async () => {
  mockProducts([{ ...mug, stock: 0 }]);
  renderApp('/');
  const button = await screen.findByRole('button', {
    name: 'Out of stock Mug',
  });

  await userEvent.click(button);

  expect(button).toHaveAttribute('aria-disabled', 'true');
  expect(screen.getByRole('link', { name: 'Cart 0 items' })).toBeVisible();
});

it('shows only the products of the chosen category', async () => {
  const headphones = {
    ...lamp,
    id: '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0005',
    name: 'Headphones',
  };
  mockProducts([headphones, mug]);
  renderApp('/');
  const categories = screen.getByRole('navigation', { name: 'Categories' });
  await screen.findByRole('heading', { name: 'Mug' });

  await userEvent.click(
    within(categories).getByRole('link', { name: 'Audio' }),
  );

  expect(screen.getByRole('heading', { name: 'Headphones' })).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Mug' })).toBeNull();
  expect(
    within(categories).getByRole('link', { current: 'page' }),
  ).toHaveTextContent('Audio');

  await userEvent.click(
    within(categories).getByRole('link', { name: 'All products' }),
  );

  expect(screen.getByRole('heading', { name: 'Mug' })).toBeVisible();
});

it('shows all products when the category in the address is unknown', async () => {
  mockProducts([lamp, mug]);
  renderApp('/?category=unknown');

  expect(await screen.findAllByRole('article')).toHaveLength(2);
});

it('replaces the products link with the order steps in the cart', async () => {
  mockProducts([mug]);
  renderApp('/?category=audio');

  expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(screen.queryByRole('list', { name: 'Order steps' })).toBeNull();

  await userEvent.click(screen.getByRole('link', { name: 'Cart 0 items' }));

  expect(screen.queryByRole('link', { name: 'Products' })).toBeNull();
  expect(screen.getAllByRole('list', { name: 'Order steps' })).not.toEqual([]);
});
