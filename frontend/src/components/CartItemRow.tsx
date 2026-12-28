import { getMaxQuantity, type CartItem } from '../cart/build-cart';
import { useCartStore } from '../cart/cart.store';
import { formatCents } from '../lib/money';
import { Button } from './Button';
import { CartNotice } from './CartNotice';
import { QuantityInput } from './QuantityInput';

interface CartItemRowProps {
  item: CartItem;
  onRemove: (productId: string) => void;
}

export function CartItemRow({ item, onRemove }: CartItemRowProps) {
  const setQuantity = useCartStore((state) => state.setQuantity);
  const acceptPrice = useCartStore((state) => state.acceptPrice);
  const { line, product, lineTotalCents, exceedsStock, priceChanged } = item;

  return (
    <li className="grid grid-cols-[5rem_1fr] gap-x-4 border-b border-line py-6 first:pt-0 sm:grid-cols-[7.5rem_1fr] sm:gap-x-6">
      <img
        src={product.imageUrl}
        alt={product.name}
        width={800}
        height={800}
        className="aspect-square w-full rounded-md bg-tile object-cover"
      />
      <div>
        <div className="flex items-baseline justify-between gap-3 font-semibold">
          <h2>{product.name}</h2>
          <p>{formatCents(lineTotalCents)}</p>
        </div>
        <p className="mt-1 text-sm text-muted">
          {formatCents(product.priceCents)} each
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <QuantityInput
            productName={product.name}
            quantity={line.quantity}
            max={getMaxQuantity(product)}
            onChange={(quantity) => setQuantity(product.id, quantity)}
          />
          <Button
            variant="text"
            aria-label={`Remove ${product.name}`}
            onClick={() => onRemove(product.id)}
          >
            Remove
          </Button>
        </div>
        {priceChanged && (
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
        {product.stock === 0 && (
          <CartNotice productName={product.name}>
            This product is out of stock. Remove it to continue.
          </CartNotice>
        )}
        {exceedsStock && product.stock > 0 && (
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
      </div>
    </li>
  );
}
