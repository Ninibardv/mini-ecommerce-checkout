import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import type { ApiError } from '../api/client';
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
import type { PendingOrder } from '../orders/order-storage';
import { usePendingOrder } from '../orders/pending-order';

export function CheckoutPage() {
  return (
    <>
      <title>Checkout | Deskform</title>
      <CheckoutContent />
    </>
  );
}

function CheckoutContent() {
  const navigate = useNavigate();
  const lines = useCartStore((state) => state.lines);
  const pendingOrder = usePendingOrder();
  const { data: products, isPending, refetch } = useProducts();
  const placeOrder = usePlaceOrder();
  const isSending = placeOrder.isPending;

  // The first attempt also saves the order, but nothing has gone wrong yet.
  const unconfirmed =
    isSending && placeOrder.variables.isFirstAttempt ? null : pendingOrder;

  function submit(totalCents: number) {
    placeOrder.mutate(
      { lines, totalCents, isFirstAttempt: pendingOrder === null },
      { onSuccess: ({ id }) => void navigate(`/orders/${id}`) },
    );
  }

  if (placeOrder.isSuccess) {
    // The ordered products have left the cart while the next page opens.
    return <CartSkeleton label="Opening your order" />;
  }
  if (lines.length === 0 && !unconfirmed) {
    return isRejected(placeOrder.error) ? (
      <StatusMessage
        role="alert"
        title={<h1>Your order was not placed</h1>}
        description={describeRejection(placeOrder.error)}
        action={<LinkButton to="/">Browse products</LinkButton>}
      />
    ) : (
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

  return unconfirmed ? (
    <UnconfirmedOrder
      order={unconfirmed}
      products={products}
      isSending={isSending}
      onRetry={() => submit(unconfirmed.expectedTotalCents)}
    />
  ) : (
    <CheckoutReview
      lines={lines}
      products={products}
      isSending={isSending}
      error={placeOrder.error}
      onPlaceOrder={submit}
    />
  );
}

interface UnconfirmedOrderProps {
  order: PendingOrder;
  products: Product[];
  isSending: boolean;
  onRetry: () => void;
}

function UnconfirmedOrder({
  order,
  products,
  isSending,
  onRetry,
}: UnconfirmedOrderProps) {
  return (
    <CheckoutLayout
      heading="Finish your order"
      description="This order was sent, but the shop has not confirmed it yet."
      items={order.items.map(({ productId, quantity }) => {
        const product = products.find(({ id }) => id === productId);
        return (
          <OrderLine
            key={productId}
            product={product}
            name={product?.name ?? 'Product that is no longer sold'}
            quantity={quantity}
          />
        );
      })}
    >
      <SummaryPanel
        itemCount={countUnits(order.items)}
        subtotalCents={order.expectedTotalCents}
        totalCents={order.expectedTotalCents}
      >
        <Notice>
          Trying again is safe: this order will not be placed twice. You can
          cancel it on the next page. Anything else in your cart stays there.
        </Notice>
        <Button
          disabled={isSending}
          onClick={onRetry}
          className="min-h-13 w-full"
        >
          {isSending ? 'Placing your order…' : 'Try again'}
        </Button>
        <TextLink to="/cart">Back to cart</TextLink>
      </SummaryPanel>
    </CheckoutLayout>
  );
}

interface CheckoutReviewProps {
  lines: CartLine[];
  products: Product[];
  isSending: boolean;
  error: Error | null;
  onPlaceOrder: (totalCents: number) => void;
}

function CheckoutReview({
  lines,
  products,
  isSending,
  error,
  onPlaceOrder,
}: CheckoutReviewProps) {
  const cart = buildCart(lines, products);
  const problem = isSending ? null : describeProblem(error, cart.hasProblems);

  return (
    <CheckoutLayout
      heading="Checkout"
      description="Check your order before you place it."
      items={cart.items.map(({ product, line, lineTotalCents }) => (
        <OrderLine
          key={product.id}
          product={product}
          name={product.name}
          quantity={line.quantity}
          price={{ unitCents: product.priceCents, lineTotalCents }}
        />
      ))}
    >
      <SummaryPanel
        itemCount={cart.availableCount}
        unavailableCount={cart.unavailableCount}
        subtotalCents={cart.subtotalCents}
        totalCents={cart.totalCents}
      >
        <Notice>{problem}</Notice>
        <Button
          disabled={isSending || cart.hasProblems}
          onClick={() => onPlaceOrder(cart.totalCents)}
          className="min-h-13 w-full"
        >
          {isSending ? 'Placing your order…' : 'Place order'}
        </Button>
        <TextLink to="/cart">Back to cart</TextLink>
        <p className="mt-2 text-center text-sm text-muted">
          No account or payment details needed.
        </p>
      </SummaryPanel>
    </CheckoutLayout>
  );
}

interface CheckoutLayoutProps {
  heading: string;
  description: string;
  items: ReactNode;
  children: ReactNode;
}

function CheckoutLayout({
  heading,
  description,
  items,
  children,
}: CheckoutLayoutProps) {
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1fr_26rem] xl:gap-8">
      <section className="min-w-0 rounded-3xl sm:border sm:border-line sm:p-8">
        <h1 className="text-3xl font-medium tracking-tight">{heading}</h1>
        <p className="mt-2 mb-6 text-muted sm:mb-8">{description}</p>
        <ul aria-label="Order items" className="space-y-4">
          {items}
        </ul>
      </section>
      {children}
    </div>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div role="alert">
      {children && (
        <p className="mb-5 flex gap-3 rounded-xl bg-white p-4 text-sm">
          <WarningIcon />
          <span>{children}</span>
        </p>
      )}
    </div>
  );
}

const rejectionReasons: Record<string, string> = {
  INSUFFICIENT_STOCK: 'There is no longer enough stock for your order.',
  PRICE_CHANGED: 'The price of your order changed.',
  PRODUCT_NOT_FOUND: 'A product in your order is no longer sold.',
};

function describeRejection({ code }: ApiError): string {
  const reason = rejectionReasons[code] ?? 'Your order was not accepted.';
  return `${reason} Nothing was ordered.`;
}

function describeProblem(
  error: Error | null,
  hasProblems: boolean,
): string | null {
  if (isRejected(error)) {
    return `${describeRejection(error)} Review your cart, then try again.`;
  }
  if (error) {
    return 'Your order was not sent. Check that your browser allows this site to save data, then try again.';
  }
  return hasProblems
    ? 'Something in your cart changed. Go back to your cart to resolve it.'
    : null;
}
