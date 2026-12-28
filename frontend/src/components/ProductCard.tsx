import type { Product } from '../api/products';
import { getMaxQuantity } from '../cart/build-cart';
import { useCartStore } from '../cart/cart.store';
import { formatCents } from '../lib/money';
import { Button } from './Button';

const LOW_STOCK = 5;

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const add = useCartStore((state) => state.add);
  const quantityInCart = useCartStore(
    (state) =>
      state.lines.find((line) => line.productId === product.id)?.quantity ?? 0,
  );
  const isOutOfStock = product.stock === 0;
  const isLimitReached =
    !isOutOfStock && quantityInCart >= getMaxQuantity(product);

  return (
    <article className="grid h-full grid-cols-[7.5rem_1fr] gap-x-4 sm:grid-cols-1 sm:grid-rows-[auto_1fr] sm:gap-y-4">
      <img
        src={product.imageUrl}
        alt={product.name}
        width={800}
        height={800}
        className={`aspect-square w-full rounded-md bg-tile object-cover ${
          isOutOfStock ? 'opacity-50' : ''
        }`}
      />
      <div className="flex min-w-0 flex-col">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold">
          <h2>{product.name}</h2>
          <p>{formatCents(product.priceCents)}</p>
        </div>
        <p className="mt-1 text-sm text-muted">{product.description}</p>
        <div className="mt-auto pt-3">
          <p className="mb-3 flex justify-between gap-3 text-sm">
            <span>{getAvailability(product.stock)}</span>
            <span aria-live="polite" className="text-accent">
              {quantityInCart > 0 && `${quantityInCart} in cart`}
            </span>
          </p>
          <Button
            className="w-full"
            disabled={isOutOfStock || isLimitReached}
            onClick={() => add(product)}
          >
            {isOutOfStock
              ? 'Out of stock'
              : isLimitReached
                ? 'No more available'
                : 'Add to cart'}{' '}
            <span className="sr-only">{product.name}</span>
          </Button>
        </div>
      </div>
    </article>
  );
}

function getAvailability(stock: number): string {
  if (stock === 0) return '';
  return stock <= LOW_STOCK ? `Only ${stock} left` : 'In stock';
}
