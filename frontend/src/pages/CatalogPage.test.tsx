import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { lamp, mockProducts, mug, renderApp } from '../test-utils';

const addMugButton = () =>
  screen.findByRole('button', { name: 'Add to cart Mug' });

it('shows products from the API', async () => {
  const fetchMock = mockProducts([mug, lamp]);
  renderApp('/');

  expect(screen.getByRole('status')).toHaveTextContent('Loading products');
  const [card] = await screen.findAllByRole('article');

  expect(fetchMock).toHaveBeenCalledWith('/api/products');
  expect(screen.getAllByRole('article')).toHaveLength(2);
  expect(card).toHaveTextContent('A stoneware mug.');
  expect(card).toHaveTextContent('$12.99');
  expect(card).toHaveTextContent('Only 3 left');
  expect(screen.getByRole('img', { name: 'Mug' })).toHaveAttribute(
    'src',
    '/products/mug.jpg',
  );
  expect(screen.queryByText('Loading products…')).not.toBeInTheDocument();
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
