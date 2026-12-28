import { useRef } from 'react';
import { useProducts } from '../api/products';
import { buildCart } from '../cart/build-cart';
import { selectItemCount, useCartStore } from '../cart/cart.store';
import { CartItemRow } from '../components/CartItemRow';
import { LinkButton } from '../components/LinkButton';
import { MissingItemRow } from '../components/MissingItemRow';
import { OrderSummary } from '../components/OrderSummary';
import { ProductsError } from '../components/ProductsError';
import { CartSkeleton } from '../components/Skeleton';
import { StatusMessage } from '../components/StatusMessage';
import { formatItemCount } from '../lib/plural';

export function CartPage() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const itemCount = useCartStore(selectItemCount);
  const remove = useCartStore((state) => state.remove);

  function handleRemove(productId: string) {
    remove(productId);
    // The pressed button disappears, so keep keyboard users on this page.
    headingRef.current?.focus();
  }

  return (
    <>
      <title>Cart | Deskform</title>
      <div className="mb-8 flex items-baseline gap-4 lg:mb-12">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-4xl font-medium tracking-tight outline-none lg:text-6xl"
        >
          Your cart
        </h1>
        {itemCount > 0 && (
          <p className="text-muted">{formatItemCount(itemCount)}</p>
        )}
      </div>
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
      <StatusMessage
        title={<p>Nothing on the desk yet</p>}
        description="Your cart is empty."
        action={<LinkButton to="/">Browse products</LinkButton>}
      />
    );
  }
  if (isPending) {
    return <CartSkeleton label="Loading your cart" />;
  }
  if (!products) {
    return <ProductsError onRetry={() => void refetch()} />;
  }

  const cart = buildCart(lines, products);

  return (
    <div className="grid items-start gap-10 xl:grid-cols-[1fr_24rem] xl:gap-16">
      <ul aria-label="Cart items" className="border-t border-line">
        {cart.items.map((item) => (
          <CartItemRow key={item.product.id} item={item} onRemove={onRemove} />
        ))}
        {cart.missingLines.map((line) => (
          <MissingItemRow
            key={line.productId}
            line={line}
            onRemove={onRemove}
          />
        ))}
      </ul>
      <OrderSummary cart={cart} />
    </div>
  );
}
