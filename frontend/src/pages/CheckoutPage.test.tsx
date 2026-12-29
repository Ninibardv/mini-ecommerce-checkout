import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CartLine } from '../cart/cart-line';
import { useCartStore } from '../cart/cart.store';
import { readOrderToken, readPendingOrder } from '../orders/order-storage';
import {
  apiError,
  connectionLost,
  lamp,
  mockApi,
  mug,
  mugOrder,
  renderApp,
  type Reply,
} from '../test-utils';

const CREATE = 'POST /api/orders';
const PRODUCTS = 'GET /api/products';
const created: Reply = () => Response.json(mugOrder, { status: 201 });

const button = (name: string) => screen.findByRole('button', { name });

function setup(create = created, products = [mug, lamp]) {
  return mockApi({
    [PRODUCTS]: () => Response.json(products),
    [CREATE]: create,
    [`GET /api/orders/${mugOrder.id}`]: () => Response.json(mugOrder),
  });
}

beforeEach(() => {
  useCartStore.getState().add(mug);
  useCartStore.getState().setQuantity(mug.id, 2);
});

it('places the order, empties the cart and opens the confirmation', async () => {
  const api = setup();
  renderApp('/cart');
  await userEvent.click(
    await screen.findByRole('link', { name: 'Continue to checkout' }),
  );

  await userEvent.click(await button('Place order'));

  expect(
    await screen.findByRole('heading', { name: 'Order confirmed' }),
  ).toHaveFocus();
  expect(screen.getByText(mugOrder.id)).toBeVisible();
  expect(useCartStore.getState().lines).toEqual([]);

  const [request] = api.requestsTo(CREATE);
  const token = request?.headers.get('X-Order-Token');
  expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(request?.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/);
  expect(JSON.parse(request?.body ?? '')).toEqual({
    items: [{ productId: mug.id, quantity: 2 }],
    expectedTotalCents: 2598,
  });
  expect(readOrderToken(mugOrder.id)).toBe(token);
  expect(readPendingOrder()).toBeNull();
});

it('sends one request when the button is pressed twice', async () => {
  let respond: (response: Response) => void = () => {};
  const api = setup(
    () => new Promise<Response>((resolve) => (respond = resolve)),
  );
  renderApp('/checkout');

  await userEvent.dblClick(await button('Place order'));

  expect(await button('Placing your order…')).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  expect(api.requestsTo(CREATE)).toHaveLength(1);
  respond(Response.json(mugOrder, { status: 201 }));
  await screen.findByRole('heading', { name: 'Order confirmed' });
});

describe('when the outcome is unknown', () => {
  it.each([
    ['the connection is lost', connectionLost],
    ['the server fails', apiError(500, 'INTERNAL_SERVER_ERROR')],
    ['a proxy fails', () => new Response('Bad gateway', { status: 502 })],
  ])('repeats the same request after %s', async (_name, failure) => {
    const api = setup(failure);
    renderApp('/checkout');
    await userEvent.click(await button('Place order'));

    expect(await screen.findByText(/has not confirmed it yet/)).toBeVisible();
    expect(useCartStore.getState().lines).toHaveLength(1);

    api.replies[CREATE] = created;
    await userEvent.click(await button('Try again'));
    await screen.findByRole('heading', { name: 'Order confirmed' });

    const [first, second] = api.requestsTo(CREATE);
    expect([...(second?.headers ?? [])]).toEqual([...(first?.headers ?? [])]);
    expect(second?.body).toBe(first?.body);
  });

  it('can be retried after a reload, even if the order took the last stock', async () => {
    const api = setup(connectionLost);
    renderApp('/checkout');
    await userEvent.click(await button('Place order'));
    await button('Try again');
    const pending = readPendingOrder();

    api.replies[CREATE] = created;
    api.replies[PRODUCTS] = () =>
      Response.json([{ ...mug, stock: 0, priceCents: 1500 }]);
    document.body.replaceChildren();
    renderApp('/cart');
    await userEvent.click(
      await screen.findByRole('link', { name: 'Continue to checkout' }),
    );
    expect(
      screen.getByRole('region', { name: 'Order summary' }),
    ).toHaveTextContent('Total$25.98');
    await userEvent.click(await button('Try again'));

    await screen.findByRole('heading', { name: 'Order confirmed' });
    const last = api.requestsTo(CREATE).at(-1);
    expect(last?.headers.get('Idempotency-Key')).toBe(pending?.idempotencyKey);
    expect(last?.headers.get('X-Order-Token')).toBe(pending?.token);
    expect(JSON.parse(last?.body ?? '')).toMatchObject({
      expectedTotalCents: 2598,
    });
  });

  it('finishes the original order first when the cart changed', async () => {
    const api = setup(connectionLost);
    renderApp('/checkout');
    await userEvent.click(await button('Place order'));
    await button('Try again');
    const pending = readPendingOrder();

    useCartStore.getState().setQuantity(mug.id, 3);
    useCartStore.getState().add(lamp);
    expect(readPendingOrder()).toEqual(pending);

    api.replies[CREATE] = created;
    await userEvent.click(await button('Try again'));
    await screen.findByRole('heading', { name: 'Order confirmed' });

    const [first, second] = api.requestsTo(CREATE);
    expect([...(second?.headers ?? [])]).toEqual([...(first?.headers ?? [])]);
    expect(second?.body).toBe(first?.body);
    expect(readOrderToken(mugOrder.id)).toBe(pending?.token);
    // The order had two mugs, so the third one and the lamp stay in the cart.
    expect(useCartStore.getState().lines).toMatchObject([
      { productId: mug.id, quantity: 1 },
      { productId: lamp.id, quantity: 1 },
    ]);
  });

  it('can be finished after the cart was cleared', async () => {
    const api = setup(connectionLost);
    renderApp('/checkout');
    await userEvent.click(await button('Place order'));
    await userEvent.click(
      await screen.findByRole('link', { name: 'Back to cart' }),
    );
    await userEvent.click(await button('Clear cart'));

    api.replies[CREATE] = created;
    await userEvent.click(
      screen.getByRole('link', { name: 'Finish earlier order' }),
    );
    await userEvent.click(await button('Try again'));

    await screen.findByRole('heading', { name: 'Order confirmed' });
    expect(api.requestsTo(CREATE)).toHaveLength(2);
  });

  it('explains a rejection after the cart was cleared', async () => {
    const api = setup(connectionLost);
    renderApp('/checkout');
    await userEvent.click(await button('Place order'));
    await button('Try again');
    act(() => useCartStore.getState().clear());

    api.replies[CREATE] = apiError(409, 'INSUFFICIENT_STOCK');
    await userEvent.click(await button('Try again'));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Your order was not placed');
    expect(alert).toHaveTextContent(/no longer enough stock/);
    expect(screen.getByRole('link', { name: 'Browse products' })).toBeVisible();
    expect(readPendingOrder()).toBeNull();
  });

  it('allows a new order with a new key and token once it is rejected', async () => {
    const api = setup(connectionLost);
    renderApp('/checkout');
    await userEvent.click(await button('Place order'));
    api.replies[CREATE] = apiError(409, 'INSUFFICIENT_STOCK');
    await userEvent.click(await button('Try again'));

    expect(await screen.findByText(/Nothing was ordered/)).toBeVisible();
    api.replies[CREATE] = created;
    await userEvent.click(await button('Place order'));
    await screen.findByRole('heading', { name: 'Order confirmed' });

    const [first, , third] = api.requestsTo(CREATE);
    for (const header of ['Idempotency-Key', 'X-Order-Token']) {
      expect(third?.headers.get(header)).not.toBe(first?.headers.get(header));
    }
  });
});

describe('with a second tab', () => {
  // Another tab writes to localStorage without this tab's store knowing.
  const saveCartInOtherTab = (lines: CartLine[]) =>
    localStorage.setItem('cart', JSON.stringify({ state: { lines } }));

  it('keeps products the other tab added while the order was sent', async () => {
    const mugLine = { productId: mug.id, quantity: 3, seenPriceCents: 1299 };
    const lampLine = { productId: lamp.id, quantity: 1, seenPriceCents: 3999 };
    setup(() => {
      saveCartInOtherTab([mugLine, lampLine]);
      return created();
    });
    renderApp('/checkout');

    await userEvent.click(await button('Place order'));
    await screen.findByRole('heading', { name: 'Order confirmed' });

    const left = [{ ...mugLine, quantity: 1 }, lampLine];
    expect(useCartStore.getState().lines).toEqual(left);
    expect(JSON.parse(localStorage.getItem('cart') ?? '')).toMatchObject({
      state: { lines: left },
    });
  });

  it('takes the products out once when both tabs finish the order', async () => {
    setup(() => {
      // The other tab finished first, and the customer added two new mugs.
      localStorage.removeItem('pending-order');
      return created();
    });
    renderApp('/checkout');

    await userEvent.click(await button('Place order'));
    await screen.findByRole('heading', { name: 'Order confirmed' });

    expect(useCartStore.getState().lines).toMatchObject([{ quantity: 2 }]);
  });

  it('shows an order sent by the other tab without claiming that it failed', async () => {
    setup();
    renderApp('/checkout');
    await button('Place order');

    localStorage.setItem(
      'pending-order',
      JSON.stringify({
        idempotencyKey: '00000000-0000-4000-8000-0000000000e1',
        token: 'A'.repeat(43),
        items: [{ productId: lamp.id, quantity: 1 }],
        expectedTotalCents: 3999,
      }),
    );
    act(() => {
      window.dispatchEvent(new StorageEvent('storage'));
    });

    expect(await button('Try again')).toBeVisible();
    expect(screen.getByRole('list', { name: 'Order items' })).toHaveTextContent(
      'LampQuantity 1',
    );
    expect(screen.getByText(/has not confirmed it yet/)).toBeVisible();
    expect(screen.queryByText(/lost|failed/i)).not.toBeInTheDocument();
  });
});

describe('when the backend rejects the order', () => {
  it.each([
    ['INSUFFICIENT_STOCK', 409, /no longer enough stock/],
    ['PRICE_CHANGED', 409, /price of your order changed/],
    ['PRODUCT_NOT_FOUND', 404, /no longer sold/],
    ['VALIDATION_ERROR', 400, /was not accepted/],
  ])('explains %s and keeps the cart', async (code, status, message) => {
    const api = setup(apiError(status, code));
    renderApp('/checkout');

    await userEvent.click(await button('Place order'));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByRole('alert')).toHaveTextContent('Nothing was ordered');
    expect(useCartStore.getState().lines).toHaveLength(1);
    expect(readPendingOrder()).toBeNull();
    await waitFor(() => expect(api.requestsTo(PRODUCTS)).toHaveLength(2));
  });
});

it.each([
  ['a new price', [{ ...mug, priceCents: 1500 }]],
  ['too little stock', [{ ...mug, stock: 1 }]],
  ['no stock', [{ ...mug, stock: 0 }]],
  ['a product that is no longer sold', [lamp]],
])('does not allow an order with %s', async (_name, products) => {
  const api = setup(created, products);
  renderApp('/checkout');
  const placeOrder = await button('Place order');

  await userEvent.click(placeOrder);

  expect(placeOrder).toHaveAttribute('aria-disabled', 'true');
  expect(screen.getByRole('alert')).toHaveTextContent('Go back to your cart');
  expect(api.requestsTo(CREATE)).toEqual([]);
});

it('keeps the cart from continuing while a problem is unresolved', async () => {
  setup(created, [{ ...mug, stock: 1 }]);
  renderApp('/cart');

  expect(await button('Continue to checkout')).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await userEvent.click(await button('Change to 1 Mug'));

  expect(
    screen.getByRole('link', { name: 'Continue to checkout' }),
  ).toBeVisible();
});

describe('when the browser cannot save data', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends no order when the key and token cannot be saved', async () => {
    const api = setup();
    renderApp('/checkout');
    const placeOrder = await button('Place order');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });

    await userEvent.click(placeOrder);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your order was not sent',
    );
    expect(api.requestsTo(CREATE)).toEqual([]);
    expect(useCartStore.getState().lines).toHaveLength(1);
  });

  it.each(['/cart', '/checkout', `/orders/${mugOrder.id}`])(
    'explains the problem on %s instead of a technical error',
    async (path) => {
      const api = setup();
      vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('denied', 'SecurityError');
      });
      renderApp(path);

      expect(
        await screen.findByRole('heading', {
          name: 'This page could not be opened',
        }),
      ).toBeVisible();
      expect(screen.getByRole('link', { name: 'Deskform' })).toBeVisible();
      expect(screen.queryByText(/denied/)).not.toBeInTheDocument();
      expect(api.requestsTo(CREATE)).toEqual([]);
    },
  );
});

it('has nothing to order when the cart is empty', async () => {
  setup();
  useCartStore.setState({ lines: [] });
  renderApp('/checkout');

  expect(await screen.findByText('Your cart is empty.')).toBeVisible();
});
