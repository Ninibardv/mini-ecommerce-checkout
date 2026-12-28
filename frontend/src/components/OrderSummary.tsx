import type { Cart } from '../cart/build-cart';
import { formatCents } from '../lib/money';

interface OrderSummaryProps {
  cart: Cart;
}

export function OrderSummary({ cart }: OrderSummaryProps) {
  const { itemCount, subtotalCents, totalCents } = cart;

  return (
    <section
      aria-labelledby="summary-heading"
      className="rounded-md bg-tile p-6 lg:sticky lg:top-24"
    >
      <h2 id="summary-heading" className="text-lg font-semibold">
        Summary
      </h2>
      <dl className="mt-4 space-y-4">
        <div className="flex justify-between gap-4">
          <dt>
            Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'})
          </dt>
          <dd>{formatCents(subtotalCents)}</dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-line pt-4 text-xl font-bold">
          <dt>Total</dt>
          <dd>{formatCents(totalCents)}</dd>
        </div>
      </dl>
    </section>
  );
}
