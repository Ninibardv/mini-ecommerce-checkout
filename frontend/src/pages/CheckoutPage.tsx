import { useNavigate } from 'react-router';
import { isRejected, usePlaceOrder } from '../api/orders';
import { type Product, useProducts } from '../api/products';
import { buildCart, countUnits } from '../cart/build-cart';
import type { CartLine } from '../cart/cart-line';
import { useCartStore } from '../cart/cart.store';
import { Button } from '../components/Button';
import { WarningIcon } from '../components/icons';
import { LinkButton } from '../components/LinkButton';
import { OrderLine } from '../components/OrderLine';
import { ProductsError } from '../components/ProductsError';
import { CartSkeleton } from '../components/Skeleton';
import { StatusMessage } from '../components/StatusMessage';
import { SummaryPanel } from '../components/SummaryPanel';
import { TextLink } from '../components/TextLink';
import { formatCents } from '../lib/money';
import { findUnconfirmedOrder } from '../orders/pending-order';

export function CheckoutPage() {
  const lines = useCartStore((state) => state.lines);
  const { data: products, isPending, refetch } = useProducts();
  const placeOrder = usePlaceOrder();

  if (placeOrder.isSuccess) {
    // The cart is already empty while the confirmation page opens.
    return <CartSkeleton label="Opening your order" />;
  }
  if (lines.length === 0) {
    return (
      <StatusMessage
        title={<h1>Nothing to order yet</h1>}
        description="Your cart is empty."
        action={<LinkButton to="/">Browse products</LinkButton>}
      />
    );
  }
  if (isPending) {
    return <CartSkeleton label="Loading your order" />;
  }
  if (!products) {
    return <ProductsError onRetry={() => void refetch()} />;
  }

  return (
    <CheckoutReview lines={lines} products={products} placeOrder={placeOrder} />
  );
}

interface CheckoutReviewProps {
  lines: CartLine[];
  products: Product[];
  placeOrder: ReturnType<typeof usePlaceOrder>;
}

function CheckoutReview({ lines, products, placeOrder }: CheckoutReviewProps) {
  const navigate = useNavigate();
  const cart = buildCart(lines, products);
  const isSending = placeOrder.isPending;
  const unconfirmed = isSending ? null : findUnconfirmedOrder(lines);
  const canPlaceOrder = !isSending && (unconfirmed || !cart.hasProblems);

  function handlePlaceOrder() {
    placeOrder.mutate(
      { lines, totalCents: cart.totalCents },
      { onSuccess: ({ id }) => void navigate(`/orders/${id}`) },
    );
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1fr_26rem] xl:gap-8">
      <title>Checkout | Deskform</title>
      <section className="min-w-0 rounded-3xl sm:border sm:border-line sm:p-8">
        <h1 className="text-3xl font-medium tracking-tight">Checkout</h1>
        <p className="mt-2 mb-6 text-muted sm:mb-8">
          Check your order before you place it.
        </p>
        <ul aria-label="Order items" className="space-y-4">
          {cart.items.map(({ product, line, lineTotalCents }) => (
            <OrderLine
              key={product.id}
              product={product}
              name={product.name}
              quantity={line.quantity}
              unitPriceCents={product.priceCents}
              lineTotalCents={lineTotalCents}
            />
          ))}
        </ul>
      </section>
      <SummaryPanel
        {...(unconfirmed
          ? {
              itemCount: countUnits(unconfirmed.items),
              subtotalCents: unconfirmed.expectedTotalCents,
              totalCents: unconfirmed.expectedTotalCents,
            }
          : {
              itemCount: cart.availableCount,
              unavailableCount: cart.unavailableCount,
              subtotalCents: cart.subtotalCents,
              totalCents: cart.totalCents,
            })}
      >
        <CheckoutNotice
          error={placeOrder.error}
          unconfirmedTotalCents={unconfirmed?.expectedTotalCents}
          hasProblems={!isSending && cart.hasProblems}
        />
        <Button
          disabled={!canPlaceOrder}
          onClick={handlePlaceOrder}
          className="min-h-13 w-full"
        >
          {isSending
            ? 'Placing your order…'
            : unconfirmed
              ? 'Try again'
              : 'Place order'}
        </Button>
        <TextLink to="/cart">Back to cart</TextLink>
        <p className="mt-2 text-center text-sm text-muted">
          No account or payment details needed.
        </p>
      </SummaryPanel>
    </div>
  );
}

const rejectionMessages: Record<string, string> = {
  INSUFFICIENT_STOCK: 'There is no longer enough stock for your order.',
  PRICE_CHANGED: 'The price of your order changed.',
  PRODUCT_NOT_FOUND: 'A product in your order is no longer sold.',
};

interface CheckoutNoticeProps {
  error: Error | null;
  unconfirmedTotalCents: number | undefined;
  hasProblems: boolean;
}

function CheckoutNotice({
  error,
  unconfirmedTotalCents,
  hasProblems,
}: CheckoutNoticeProps) {
  const message = getMessage();

  return (
    <div role="alert">
      {message && (
        <p className="mb-5 flex gap-3 rounded-xl bg-white p-4 text-sm">
          <WarningIcon />
          <span>{message}</span>
        </p>
      )}
    </div>
  );

  function getMessage(): string | null {
    if (unconfirmedTotalCents !== undefined) {
      return `We could not confirm your order for ${formatCents(unconfirmedTotalCents)}. Trying again is safe: it will not be placed twice. If you change your cart first, you place a second, separate order.`;
    }
    if (isRejected(error)) {
      const reason =
        rejectionMessages[error.code] ?? 'Your order was not accepted.';
      return `${reason} Nothing was ordered. Review your cart, then try again.`;
    }
    if (error) {
      return 'Your order was not sent. Check that your browser allows this site to save data, then try again.';
    }
    return hasProblems
      ? 'Something in your cart changed. Go back to your cart to resolve it.'
      : null;
  }
}
