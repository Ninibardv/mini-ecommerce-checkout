import { Link, Outlet, ScrollRestoration } from 'react-router';
import { selectItemCount, useCartStore } from '../cart/cart.store';

export function Layout() {
  const itemCount = useCartStore(selectItemCount);

  return (
    <>
      <a
        href="#content"
        className="absolute left-4 z-20 -translate-y-full rounded-md bg-accent px-4 py-3 text-sm font-semibold text-white focus:translate-y-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-10 border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="text-lg font-bold tracking-tight">
            Mini Checkout
          </Link>
          <nav aria-label="Main">
            <Link
              to="/cart"
              className="flex min-h-11 items-center gap-2 font-semibold hover:text-accent"
            >
              Cart{' '}
              <span
                className={`min-w-7 rounded-full px-2 py-0.5 text-center text-sm tabular-nums ${
                  itemCount > 0 ? 'bg-accent text-white' : 'bg-tile text-muted'
                }`}
              >
                {itemCount}
              </span>{' '}
              <span className="sr-only">
                {itemCount === 1 ? 'item' : 'items'}
              </span>
            </Link>
          </nav>
        </div>
      </header>
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto max-w-7xl px-4 py-8 outline-none sm:px-6 lg:px-8 lg:py-12"
      >
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
}
