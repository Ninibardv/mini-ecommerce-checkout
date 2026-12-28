import type { Cart } from '../cart/build-cart';
import { Button } from './Button';
import { LinkButton } from './LinkButton';
import { SummaryPanel } from './SummaryPanel';
import { TextLink } from './TextLink';

interface OrderSummaryProps {
  cart: Cart;
  hasUnconfirmedOrder: boolean;
}

export function OrderSummary({ cart, hasUnconfirmedOrder }: OrderSummaryProps) {
  // An unconfirmed order may have taken the last stock itself, so its retry
  // must stay possible even when the cart now reports a problem.
  const canContinue = hasUnconfirmedOrder || !cart.hasProblems;

  return (
    <SummaryPanel
      itemCount={cart.availableCount}
      unavailableCount={cart.unavailableCount}
      subtotalCents={cart.subtotalCents}
      totalCents={cart.totalCents}
    >
      {hasUnconfirmedOrder && (
        <p className="mb-4 text-sm">
          An earlier order is not confirmed yet. Continue to finish it first.
        </p>
      )}
      {canContinue ? (
        <LinkButton to="/checkout" className="min-h-13 w-full">
          Continue to checkout
        </LinkButton>
      ) : (
        <>
          <p id="checkout-problem" className="mb-4 text-sm">
            Resolve the notices in your cart to continue.
          </p>
          <Button
            disabled
            aria-describedby="checkout-problem"
            className="min-h-13 w-full"
          >
            Continue to checkout
          </Button>
        </>
      )}
      <TextLink to="/">Continue shopping</TextLink>
    </SummaryPanel>
  );
}
