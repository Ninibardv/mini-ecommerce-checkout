import type { Product } from '../api/products';
import { getMaxQuantity } from '../cart/build-cart';
import { useCartStore, useQuantityInCart } from '../cart/cart.store';
import { Button } from './Button';

interface AddToCartButtonProps {
  product: Product;
  className?: string;
}

export function AddToCartButton({ product, className }: AddToCartButtonProps) {
  const add = useCartStore((state) => state.add);
  const quantityInCart = useQuantityInCart(product.id);
  const isOutOfStock = product.stock === 0;
  const isLimitReached = quantityInCart >= getMaxQuantity(product);

  function getLabel(): string {
    if (isOutOfStock) return 'Out of stock';
    return isLimitReached ? 'No more available' : 'Add to cart';
  }

  return (
    <Button
      className={className}
      disabled={isLimitReached}
      onClick={() => add(product)}
    >
      {getLabel()} <span className="sr-only">{product.name}</span>
    </Button>
  );
}
