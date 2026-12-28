import { useRef } from 'react';
import { Link } from 'react-router';
import { useProducts } from '../api/products';
import { buildCart } from '../cart/build-cart';
import { useCartStore } from '../cart/cart.store';
import { Button } from '../components/Button';
import { CartItemRow } from '../components/CartItemRow';
import { OrderSummary } from '../components/OrderSummary';
import { ProductsError } from '../components/ProductsError';
import { StatusMessage } from '../components/StatusMessage';

export function CartPage() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const remove = useCartStore((state) => state.remove);

  function handleRemove(productId: string) {
    remove(productId);
    // The pressed button disappears, so keep keyboard users on this page.
    headingRef.current?.focus();
  }

  return (
    <>
      <title>Cart | Mini Checkout</title>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mb-8 text-3xl font-bold tracking-tight outline-none"
      >
        Your cart
      </h1>
      <CartContent onRemove={handleRemove} />
    </>
  );
}

interface CartContentProps {
  onRemove: (productId: string) => void;
}

function CartContent({ onRemove }: CartContentProps) {
  const lines = useCartStore((state) => state.lines);
  const { data: products, isPending, refetch } = useProducts();

  if (lines.length === 0) {
    return (
      <StatusMessage title="Your cart is empty">
        <Link
          to="/"
          className="mt-6 inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-strong"
        >
          Browse products
        </Link>
      </StatusMessage>
    );
  }
  if (isPending) {
    return <StatusMessage role="status" title="Loading your cart…" />;
  }
  if (!products) {
    return <ProductsError onRetry={() => void refetch()} />;
  }

  const cart = buildCart(lines, products);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem] lg:gap-12">
      <ul aria-label="Cart items">
        {cart.items.map((item) => (
          <CartItemRow key={item.product.id} item={item} onRemove={onRemove} />
        ))}
        {cart.missingLines.map(({ productId }) => (
          <li
            key={productId}
            className="flex items-center justify-between gap-4 border-b border-line py-6"
          >
            <p>This product is no longer sold.</p>
            <Button
              variant="text"
              aria-label="Remove product that is no longer sold"
              onClick={() => onRemove(productId)}
            >
              Remove
            </Button>
          </li>
        ))}
      </ul>
      <OrderSummary cart={cart} />
    </div>
  );
}
