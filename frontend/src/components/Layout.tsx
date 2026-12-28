import { Link, Outlet, ScrollRestoration } from 'react-router';
import { selectItemCount, useCartStore } from '../cart/cart.store';

export function Layout() {
  const itemCount = useCartStore(selectItemCount);

  return (
    <>
      <a
        href="#content"
        className="absolute left-4 z-20 -translate-y-full rounded-lg bg-ink px-4 py-3 text-sm font-medium text-white focus:translate-y-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-10 bg-white">
        <div className="mx-auto max-w-[90rem] px-4 sm:px-8 lg:px-12">
          <div className="flex h-18 items-end justify-between border-b-2 border-ink lg:h-22">
            {/* The wordmark stands on the line below it, like an object on a desk. */}
            <Link
              to="/"
              className="-mb-[0.125em] text-3xl leading-none font-semibold tracking-[-0.045em] lg:text-[2.5rem]"
            >
              Deskform
            </Link>
            <nav aria-label="Main">
              <Link
                to="/cart"
                className="mb-2 flex min-h-11 items-center gap-2.5 font-medium underline-offset-4 hover:underline"
              >
                Cart{' '}
                <span
                  className={`grid h-7 min-w-7 place-items-center rounded-full px-2 text-sm ${
                    itemCount > 0 ? 'bg-ink text-white' : 'bg-tile text-muted'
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
        </div>
      </header>
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto max-w-[90rem] px-4 pt-8 pb-20 outline-none sm:px-8 lg:px-12 lg:pt-14 lg:pb-28"
      >
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
}
