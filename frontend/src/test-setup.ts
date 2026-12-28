import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { useCartStore } from './cart/cart.store';

beforeEach(() => {
  // jsdom does not implement scrolling, which the router uses.
  vi.stubGlobal('scrollTo', vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  useCartStore.setState({ lines: [] });
  localStorage.clear();
});
