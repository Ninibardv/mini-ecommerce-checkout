import type { Product } from '../api/products';

interface ProductPhotoProps {
  product: Product;
  className?: string;
}

export function ProductPhoto({ product, className = '' }: ProductPhotoProps) {
  return (
    <div className={`overflow-hidden bg-photo ${className}`}>
      <img
        src={product.imageUrl}
        alt={product.name}
        width={1200}
        height={1200}
        className={`size-full object-cover ${
          product.stock === 0 ? 'opacity-45' : ''
        }`}
      />
    </div>
  );
}
