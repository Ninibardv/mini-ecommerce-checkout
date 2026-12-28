import { Link } from 'react-router';
import type { Cart } from '../cart/build-cart';
import { formatCents } from '../lib/money';
import { formatItemCount } from '../lib/plural';
import { Button } from './Button';

interface OrderSummaryProps {
  cart: Cart;
}

export function OrderSummary({ cart }: OrderSummaryProps) {
  const { availableCount, unavailableCount, subtotalCents, totalCents } = cart;

  return (
    <section
      aria-labelledby="summary-heading"
      className="rounded-2xl bg-tile p-6 sm:p-8 lg:sticky lg:top-32"
    >
      <h2 id="summary-heading" className="text-xl font-medium">
        Order summary
      </h2>
      <dl className="mt-6 space-y-3">
        <div className="flex justify-between gap-4">
          <dt>Subtotal ({formatItemCount(availableCount)})</dt>
          <dd>{formatCents(subtotalCents)}</dd>
        </div>
        {unavailableCount > 0 && (
          <div className="flex justify-between gap-4 text-muted">
            <dt>Unavailable ({formatItemCount(unavailableCount)})</dt>
            <dd>Not included</dd>
          </div>
        )}
        <div className="mt-6 flex items-baseline justify-between gap-4 border-t border-ink pt-5">
          <dt className="font-medium">Total</dt>
          <dd className="text-3xl font-medium tracking-tight">
            {formatCents(totalCents)}
          </dd>
        </div>
      </dl>
      {/* Order creation is connected in the checkout stage. */}
      <Button disabled className="mt-8 min-h-13 w-full text-base">
        Place order
      </Button>
      <Link
        to="/"
        className="mt-2 flex min-h-11 items-center justify-center text-sm font-medium underline underline-offset-4 hover:text-muted"
      >
        Continue shopping
      </Link>
    </section>
  );
}
