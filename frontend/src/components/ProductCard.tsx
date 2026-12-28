import type { Product } from '../api/products';
import { formatCents } from '../lib/money';
import { AddToCartButton } from './AddToCartButton';
import { ProductAvailability } from './ProductAvailability';
import { ProductPhoto } from './ProductPhoto';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <article className="flex h-full flex-col">
      <ProductPhoto
        product={product}
        className="mb-4 aspect-square rounded-xl max-lg:group-[:last-child:nth-child(odd)]:aspect-[3/2]"
      />
      <h2 className="text-lg leading-snug font-medium">{product.name}</h2>
      <p className="mt-1 mb-3 text-sm text-pretty text-muted">
        {product.description}
      </p>
      <div className="mt-auto">
        <ProductAvailability product={product} />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-lg font-medium">
            {formatCents(product.priceCents)}
          </p>
          <AddToCartButton product={product} className="max-sm:w-full" />
        </div>
      </div>
    </article>
  );
}
