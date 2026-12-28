import { useEffect, useRef } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  ScrollRestoration,
  useLocation,
} from 'react-router';
import { selectItemCount, useCartStore } from '../cart/cart.store';
import { CheckoutSteps, type CheckoutStep } from './CheckoutSteps';
import { BagIcon } from './icons';

export function Layout() {
  const itemCount = useCartStore(selectItemCount);
  const { pathname } = useLocation();
  const step = findCheckoutStep(pathname);
  const { mainRef, announcementRef } = usePageFocus(pathname);

  return (
    <>
      <a
        href="#content"
        className="absolute left-4 z-20 -translate-y-full rounded-lg bg-ink px-4 py-3 text-sm font-medium text-white focus:translate-y-2"
      >
        Skip to content
      </a>
      <header
        className={`sticky top-0 z-10 bg-white ${step ? 'border-b border-line' : ''}`}
      >
        <div className="relative mx-auto flex h-18 max-w-[90rem] items-stretch px-4 sm:px-8 lg:h-22 lg:px-12">
          <div
            className={`flex items-center xl:w-52 ${step ? '' : 'border-r border-line pr-4 sm:pr-8 xl:pr-0'}`}
          >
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
            {step ? (
              <div className="absolute left-1/2 -translate-x-1/2 max-md:hidden">
                <CheckoutSteps current={step} />
              </div>
            ) : (
              <NavLink
                to="/"
                end
                className="flex min-h-11 items-center border-b-2 border-transparent hover:border-line aria-[current=page]:border-ink"
              >
                Products
              </NavLink>
            )}
            <Link
              to="/cart"
              className="ml-auto flex min-h-11 items-center gap-2 underline-offset-4 hover:underline"
            >
              <BagIcon />
              <span className={step ? 'sr-only' : 'max-sm:sr-only'}>
                Cart
              </span>{' '}
              <span
                className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs ${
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
        {step && (
          <div className="pb-4 md:hidden">
            <CheckoutSteps current={step} />
          </div>
        )}
      </header>
      <p ref={announcementRef} aria-live="polite" className="sr-only" />
      <main
        ref={mainRef}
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

// Opening a page does not reload the document, so the browser neither moves
// focus nor announces the new page.
function usePageFocus(pathname: string) {
  const mainRef = useRef<HTMLElement>(null);
  const announcementRef = useRef<HTMLParagraphElement>(null);
  const previousPathname = useRef(pathname);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;

    // The order page has already focused its own heading.
    if (mainRef.current?.contains(document.activeElement)) return;
    mainRef.current?.focus({ preventScroll: true });
    if (announcementRef.current) {
      announcementRef.current.textContent = document.title;
    }
  }, [pathname]);

  return { mainRef, announcementRef };
}

function findCheckoutStep(pathname: string): CheckoutStep | undefined {
  if (pathname === '/cart') return 'Cart';
  if (pathname === '/checkout') return 'Checkout';
  if (pathname.startsWith('/orders/')) return 'Confirmation';
  return undefined;
}
