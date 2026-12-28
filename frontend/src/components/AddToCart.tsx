import { useState } from 'react';
import type { Product } from '../api/products';
import { getMaxQuantity } from '../cart/build-cart';
import { useCartStore, useQuantityInCart } from '../cart/cart.store';
import { Button } from './Button';
import { QuantityInput } from './QuantityInput';

interface AddToCartProps {
  product: Product;
  className?: string;
}

export function AddToCart({ product, className = '' }: AddToCartProps) {
  const add = useCartStore((state) => state.add);
  const quantityInCart = useQuantityInCart(product.id);
  const [selected, setSelected] = useState(1);

  const remaining = Math.max(getMaxQuantity(product) - quantityInCart, 0);
  // The stock or the cart can change after the quantity was chosen.
  const quantity = Math.max(Math.min(selected, remaining), 1);

  function handleAdd() {
    add(product, quantity);
    setSelected(1);
  }

  function getLabel(): string {
    if (product.stock === 0) return 'Out of stock';
    return remaining === 0 ? 'No more available' : 'Add to cart';
  }

  // The parent places both controls, so that the price can share their row.
  return (
    <>
      <QuantityInput
        isCompact
        productName={product.name}
        quantity={quantity}
        max={remaining}
        onChange={setSelected}
        className="[grid-area:quantity]"
      />
      <Button
        disabled={remaining === 0}
        onClick={handleAdd}
        className={`[grid-area:button] ${remaining === 0 ? 'px-3!' : ''} ${className}`}
      >
        {getLabel()} <span className="sr-only">{product.name}</span>
      </Button>
    </>
  );
}
