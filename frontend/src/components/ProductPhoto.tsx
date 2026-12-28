import type { Product } from '../api/products';

interface ProductPhotoProps {
  product: Product;
  className?: string;
  isDimmed?: boolean;
}

export function ProductPhoto({
  product,
  className = '',
  isDimmed = product.stock === 0,
}: ProductPhotoProps) {
  return (
    <div className={`overflow-hidden bg-photo ${className}`}>
      <img
        src={product.imageUrl}
        alt={product.name}
        width={1200}
        height={1200}
        className={`size-full object-cover ${isDimmed ? 'opacity-45' : ''}`}
      />
    </div>
  );
}
