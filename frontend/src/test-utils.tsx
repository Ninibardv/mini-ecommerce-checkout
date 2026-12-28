import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { vi } from 'vitest';
import type { Order } from './api/orders';
import type { Product } from './api/products';
import { routes } from './routes';

export const mug: Product = {
  id: '00000000-0000-4000-8000-00000000000a',
  name: 'Mug',
  description: 'A stoneware mug.',
  imageUrl: '/products/mug.jpg',
  priceCents: 1299,
  stock: 3,
};

export const lamp: Product = {
  id: '00000000-0000-4000-8000-00000000000b',
  name: 'Lamp',
  description: 'A desk lamp.',
  imageUrl: '/products/lamp.jpg',
  priceCents: 3999,
  stock: 10,
};

export function mockProducts(products: Product[]) {
  const fetchMock = vi.fn<typeof fetch>(() =>
    Promise.resolve(Response.json(products)),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export function renderApp(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider
        router={createMemoryRouter(routes, { initialEntries: [path] })}
      />
    </QueryClientProvider>,
  );
  return queryClient;
}

export type Reply = () => Response | Promise<Response>;

// Answers each request by "METHOD /path". A reply can be replaced later.
export function mockApi(replies: Record<string, Reply>) {
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${url}`;
    const reply = replies[key];
    return reply
      ? Promise.resolve().then(reply)
      : Promise.reject(new Error(`Unexpected request: ${key}`));
  });
  vi.stubGlobal('fetch', fetchMock);

  return {
    replies,
    requestsTo: (key: string) =>
      fetchMock.mock.calls
        .filter(([url, init]) => `${init?.method ?? 'GET'} ${url}` === key)
        .map(([, init]) => ({
          headers: new Headers(init?.headers),
          body: typeof init?.body === 'string' ? init.body : null,
        })),
  };
}

export const connectionLost: Reply = () =>
  Promise.reject(new TypeError('Failed to fetch'));

export const apiError =
  (statusCode: number, code: string): Reply =>
  () =>
    Response.json({ statusCode, code, message: code }, { status: statusCode });

export const mugOrder: Order = {
  id: '00000000-0000-4000-8000-0000000000f1',
  status: 'CONFIRMED',
  items: [
    {
      productId: mug.id,
      productName: 'Mug',
      unitPriceCents: 1299,
      quantity: 2,
      lineTotalCents: 2598,
    },
  ],
  subtotalCents: 2598,
  totalCents: 2598,
  createdAt: '2026-12-28T12:00:00.000Z',
};
