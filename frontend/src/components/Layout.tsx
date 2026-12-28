import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { selectItemCount, useCartStore } from '../cart/cart.store';
import { BasketIcon } from './icons';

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
        <div className="mx-auto flex h-18 max-w-[90rem] items-stretch px-4 sm:px-8 lg:h-22 lg:px-12">
          <div className="flex items-center border-r border-line pr-4 sm:pr-8 xl:w-52 xl:pr-0">
            <Link
              to="/"
              className="text-[1.625rem] leading-none font-semibold tracking-[-0.045em] sm:text-3xl lg:text-4xl"
            >
              Deskform
            </Link>
          </div>
          <nav
            aria-label="Main"
            className="flex grow items-center justify-between pl-4 font-medium sm:pl-8 xl:pl-12"
          >
            <NavLink
              to="/"
              end
              className="flex min-h-11 items-center border-b-2 border-transparent hover:border-line aria-[current=page]:border-ink"
            >
              Products
            </NavLink>
            <Link
              to="/cart"
              className="flex min-h-11 items-center gap-2.5 underline-offset-4 hover:underline"
            >
              <BasketIcon />
              <span className="max-sm:sr-only">Cart</span>{' '}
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
