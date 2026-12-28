import { getMaxQuantity, type CartItem } from '../cart/build-cart';
import { useCartStore } from '../cart/cart.store';
import { formatCents } from '../lib/money';
import { Button } from './Button';
import { CartNotice } from './CartNotice';
import { CloseIcon } from './icons';
import { ProductPhoto } from './ProductPhoto';
import { QuantityInput } from './QuantityInput';

interface CartItemRowProps {
  item: CartItem;
  onRemove: (productId: string) => void;
}

export function CartItemRow({ item, onRemove }: CartItemRowProps) {
  const setQuantity = useCartStore((state) => state.setQuantity);
  const acceptPrice = useCartStore((state) => state.acceptPrice);
  const { line, product, lineTotalCents } = item;

  return (
    <li className="rounded-2xl border border-line p-3 sm:rounded-3xl">
      <div className="grid grid-cols-[4rem_1fr_auto] items-center gap-x-3 gap-y-3 [grid-template-areas:'photo_name_remove'_'quantity_quantity_total'] min-[23rem]:[grid-template-areas:'photo_name_remove'_'photo_quantity_total'] min-[23rem]:grid-cols-[6rem_1fr_auto] min-[23rem]:gap-x-4 sm:grid-cols-[7rem_1fr_8rem_6.5rem_2.75rem] sm:gap-x-6 sm:pr-2 sm:[grid-template-areas:'photo_name_quantity_total_remove']">
        <ProductPhoto
          product={product}
          className="aspect-square self-start rounded-xl [grid-area:photo] sm:rounded-2xl"
        />
        <div className="[grid-area:name]">
          <h2 className="leading-snug font-medium sm:text-lg">
            {product.name}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {formatCents(product.priceCents)} each
          </p>
        </div>
        <div className="[grid-area:quantity]">
          <QuantityInput
            productName={product.name}
            quantity={line.quantity}
            max={getMaxQuantity(product)}
            onChange={(quantity) => setQuantity(product.id, quantity)}
          />
        </div>
        <p className="text-right font-medium [grid-area:total] sm:text-lg">
          {item.isOutOfStock ? (
            <span className="text-sm text-muted">Not included</span>
          ) : (
            formatCents(lineTotalCents)
          )}
        </p>
        <Button
          variant="icon"
          className="self-start justify-self-end text-danger [grid-area:remove] max-sm:-mt-2 max-sm:-mr-1 sm:self-center"
          aria-label={`Remove ${product.name}`}
          onClick={() => onRemove(product.id)}
        >
          <CloseIcon />
        </Button>
      </div>
      {item.priceChanged && (
        <CartNotice
          productName={product.name}
          action={{
            label: 'Accept new price',
            onClick: () => acceptPrice(product.id, product.priceCents),
          }}
        >
          The price changed from {formatCents(line.seenPriceCents)} to{' '}
          {formatCents(product.priceCents)}.
        </CartNotice>
      )}
      {item.isOutOfStock && (
        <CartNotice productName={product.name}>
          This product is out of stock. Remove it to continue.
        </CartNotice>
      )}
      {item.exceedsStock && (
        <CartNotice
          productName={product.name}
          action={{
            label: `Change to ${product.stock}`,
            onClick: () => setQuantity(product.id, product.stock),
          }}
        >
          Only {product.stock} left, but your cart has {line.quantity}.
        </CartNotice>
      )}
    </li>
  );
}
