import type { Product } from '../api/products';
import { useQuantityInCart } from '../cart/cart.store';

const LOW_STOCK = 5;

interface ProductAvailabilityProps {
  product: Product;
}

export function ProductAvailability({ product }: ProductAvailabilityProps) {
  const quantityInCart = useQuantityInCart(product.id);
  const { stock } = product;

  return (
    <p className="flex flex-wrap gap-x-3 text-sm">
      {stock > LOW_STOCK && <span className="text-muted">In stock</span>}
      {stock > 0 && stock <= LOW_STOCK && (
        <span className="font-medium">Only {stock} left</span>
      )}
      {stock === 0 && <span className="text-muted">Currently unavailable</span>}
      <span aria-live="polite" className="font-medium">
        {quantityInCart > 0 && `${quantityInCart} in cart`}
      </span>
    </p>
  );
}
