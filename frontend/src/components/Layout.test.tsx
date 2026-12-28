import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { useCartStore } from '../cart/cart.store';
import { mockProducts, mug, renderApp } from '../test-utils';

it('moves focus to a newly opened page and announces its title', async () => {
  mockProducts([mug]);
  useCartStore.getState().add(mug);
  renderApp('/');
  expect(document.body).toHaveFocus();

  screen.getByRole('link', { name: 'Cart 1 item' }).focus();
  await userEvent.keyboard('{Enter}');

  expect(screen.getByRole('main')).toHaveFocus();
  expect(
    screen.getByText('Cart | Deskform', { selector: 'p' }),
  ).toHaveAttribute('aria-live', 'polite');

  await userEvent.click(
    await screen.findByRole('link', { name: 'Continue to checkout' }),
  );

  expect(screen.getByRole('main')).toHaveFocus();
  expect(
    screen.getByText('Checkout | Deskform', { selector: 'p' }),
  ).toBeInTheDocument();
});

it('keeps focus on the chosen category', async () => {
  mockProducts([mug]);
  renderApp('/');
  const audio = screen.getByRole('link', { name: 'Audio' });

  await userEvent.click(audio);

  expect(audio).toHaveFocus();
});
