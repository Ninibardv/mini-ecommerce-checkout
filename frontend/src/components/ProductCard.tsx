import type { Product } from '../api/products';
import { formatCents } from '../lib/money';
import { AddToCart } from './AddToCart';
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
      <div className="@container mt-auto">
        <ProductAvailability product={product} />
        <div className="mt-3 grid grid-cols-[1fr_auto] items-center gap-3 [grid-template-areas:'price_price'_'quantity_quantity'_'button_button'] @min-[10.5rem]:gap-x-1 @min-[10.5rem]:[grid-template-areas:'price_quantity'_'button_button'] @min-[12.5rem]:grid-cols-[auto_1fr] @min-[12.5rem]:gap-x-2 @min-[12.5rem]:[grid-template-areas:'price_price'_'quantity_button'] @min-[19rem]:grid-cols-[1fr_auto_auto] @min-[19rem]:gap-x-3 @min-[19rem]:[grid-template-areas:'price_quantity_button']">
          <p className="text-lg font-medium [grid-area:price]">
            {formatCents(product.priceCents)}
          </p>
          <AddToCart
            product={product}
            className="@min-[12.5rem]:justify-self-end"
          />
        </div>
      </div>
    </article>
  );
}
