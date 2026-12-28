import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { saveOrderToken } from '../orders/order-storage';
import {
  apiError,
  connectionLost,
  mockApi,
  mug,
  mugOrder,
  renderApp,
} from '../test-utils';

const PATH = `/orders/${mugOrder.id}`;
const READ = `GET /api${PATH}`;
const CANCEL = `POST /api${PATH}/cancel`;
const token = 'A'.repeat(43);
const cancelled = () => Response.json({ ...mugOrder, status: 'CANCELLED' });

const setup = () =>
  mockApi({
    'GET /api/products': () => Response.json([mug]),
    [READ]: () => Response.json(mugOrder),
    [CANCEL]: cancelled,
  });

const click = async (name: string) =>
  userEvent.click(await screen.findByRole('button', { name }));

const heading = (name: string) => screen.findByRole('heading', { name });

it('does not request an order this browser has no token for', async () => {
  const api = setup();
  renderApp(PATH);

  await heading('This order cannot be opened');
  expect(api.requestsTo(READ)).toEqual([]);
});

describe('with a saved token', () => {
  beforeEach(() => saveOrderToken(mugOrder.id, token));

  it('shows the order and sends the token only in the header', async () => {
    const api = setup();
    renderApp(PATH);

    await heading('Order confirmed');
    expect(screen.getByText(mugOrder.id)).toBeVisible();
    expect(screen.getByText('Confirmed')).toBeVisible();
    expect(screen.getByRole('list', { name: 'Order items' })).toHaveTextContent(
      'Mug2 × $12.99$25.98',
    );
    expect(
      screen.getByRole('region', { name: 'Order summary' }),
    ).toHaveTextContent('Subtotal (2 items)$25.98Total$25.98');
    expect(api.requestsTo(READ)[0]?.headers.get('X-Order-Token')).toBe(token);
  });

  it('shows the same message when the backend refuses the token', async () => {
    const api = setup();
    api.replies[READ] = apiError(404, 'ORDER_NOT_FOUND');
    renderApp(PATH);

    await heading('This order cannot be opened');
    expect(api.requestsTo(READ)).toHaveLength(1);
  });

  it('loads the order after a retry', async () => {
    const api = setup();
    api.replies[READ] = connectionLost;
    renderApp(PATH);
    await screen.findByRole('alert', {}, { timeout: 3000 });

    api.replies[READ] = () => Response.json(mugOrder);
    await click('Try again');

    await heading('Order confirmed');
  });

  it('cancels the order only after a confirmation', async () => {
    const api = setup();
    renderApp(PATH);

    await click('Cancel order');
    await click('Keep order');
    expect(screen.getByRole('button', { name: 'Cancel order' })).toHaveFocus();
    expect(api.requestsTo(CANCEL)).toEqual([]);

    await click('Cancel order');
    await click('Yes, cancel it');

    expect(await heading('Order cancelled')).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Cancel order' })).toBeNull();
    expect(api.requestsTo(CANCEL)).toHaveLength(1);
    expect(api.requestsTo(CANCEL)[0]?.headers.get('X-Order-Token')).toBe(token);
  });

  it('recovers when the response to a successful cancellation was lost', async () => {
    const api = setup();
    api.replies[CANCEL] = connectionLost;
    renderApp(PATH);
    await click('Cancel order');
    await click('Yes, cancel it');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not confirm the cancellation.',
    );

    api.replies[CANCEL] = apiError(409, 'ORDER_NOT_CANCELLABLE');
    api.replies[READ] = cancelled;
    await click('Yes, cancel it');

    await heading('Order cancelled');
  });
});
