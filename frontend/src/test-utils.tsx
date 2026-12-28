import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { vi } from 'vitest';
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
