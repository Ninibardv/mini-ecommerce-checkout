import { useRef } from 'react';
import { useProducts } from '../api/products';
import { buildCart, type Cart } from '../cart/build-cart';
import { selectItemCount, useCartStore } from '../cart/cart.store';
import { Button } from '../components/Button';
import { CartBanner } from '../components/CartBanner';
import { CartItemRow } from '../components/CartItemRow';
import { CloseIcon } from '../components/icons';
import { LinkButton } from '../components/LinkButton';
import { MissingItemRow } from '../components/MissingItemRow';
import { OrderSummary } from '../components/OrderSummary';
import { ProductsError } from '../components/ProductsError';
import { CartSkeleton } from '../components/Skeleton';
import { StatusMessage } from '../components/StatusMessage';
import { formatItemCount } from '../lib/plural';
import { usePendingOrder } from '../orders/pending-order';

export function CartPage() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const lines = useCartStore((state) => state.lines);
  const itemCount = useCartStore(selectItemCount);
  const remove = useCartStore((state) => state.remove);
  const clear = useCartStore((state) => state.clear);
  const { data: products, isPending, refetch } = useProducts();
  const hasUnconfirmedOrder = usePendingOrder() !== null;
  const isEmpty = lines.length === 0;
  const cart = products && !isEmpty ? buildCart(lines, products) : undefined;

  // The pressed button disappears, so keep keyboard users on this page.
  function focusHeading() {
    headingRef.current?.focus();
  }

  function handleRemove(productId: string) {
    remove(productId);
    focusHeading();
  }

  function handleClear() {
    clear();
    focusHeading();
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1fr_26rem] xl:gap-8">
      <title>Cart | Deskform</title>
      <section
        aria-labelledby="cart-heading"
        className={`min-w-0 ${cart ? '' : 'xl:col-span-2'} ${isEmpty ? '' : 'rounded-3xl sm:border sm:border-line sm:p-8'}`}
      >
        <div className="mb-6 flex items-center gap-3 sm:mb-8">
          <h1
            id="cart-heading"
            ref={headingRef}
            tabIndex={-1}
            className="text-3xl font-medium tracking-tight outline-none"
          >
            Cart
          </h1>
          {!isEmpty && (
            <>
              <p className="text-muted">({formatItemCount(itemCount)})</p>
              <Button
                variant="danger"
                className="-mr-2 ml-auto sm:text-base"
                onClick={handleClear}
              >
                <CloseIcon />
                Clear cart
              </Button>
            </>
          )}
        </div>
        {isEmpty && (
          <StatusMessage
            title={<p>Nothing on the desk yet</p>}
            description={
              hasUnconfirmedOrder
                ? 'Your cart is empty, but an earlier order is not confirmed yet.'
                : 'Your cart is empty.'
            }
            action={
              hasUnconfirmedOrder ? (
                <LinkButton to="/checkout">Finish earlier order</LinkButton>
              ) : (
                <LinkButton to="/">Browse products</LinkButton>
              )
            }
          />
        )}
        {!isEmpty && isPending && <CartSkeleton label="Loading your cart" />}
        {!isEmpty && !isPending && !products && (
          <ProductsError onRetry={() => void refetch()} />
        )}
        {cart && <CartItems cart={cart} onRemove={handleRemove} />}
      </section>
      {cart && (
        <OrderSummary cart={cart} hasUnconfirmedOrder={hasUnconfirmedOrder} />
      )}
      {cart && <CartBanner />}
    </div>
  );
}

interface CartItemsProps {
  cart: Cart;
  onRemove: (productId: string) => void;
}

function CartItems({ cart, onRemove }: CartItemsProps) {
  return (
    <>
      {/* Every row names its own values, so the column titles are visual only. */}
      <div
        aria-hidden="true"
        className="mb-4 grid grid-cols-[7rem_1fr_8rem_6.5rem_2.75rem] gap-x-6 pr-5 max-sm:hidden"
      >
        <span className="col-span-2">Product</span>
        <span>Quantity</span>
        <span className="text-right">Price</span>
      </div>
      <ul aria-label="Cart items" className="space-y-4">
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
    </>
  );
}
