import type { Product } from '../api/products';
import { formatCents } from '../lib/money';
import { AddToCart } from './AddToCart';
import { ProductAvailability } from './ProductAvailability';
import { ProductPhoto } from './ProductPhoto';

interface FeaturedProductProps {
  product: Product;
}

export function FeaturedProduct({ product }: FeaturedProductProps) {
  return (
    <article className="grid gap-6 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-8">
      <p className="text-2xl leading-tight font-medium tracking-tight text-balance lg:col-span-4 lg:-mt-1 lg:max-w-64 lg:text-3xl lg:leading-tight">
        Discover our workspace essentials
      </p>
      <ProductPhoto
        product={product}
        className="aspect-square rounded-2xl sm:aspect-[4/3] lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1 lg:aspect-[4/3]"
      />
      <div className="lg:col-span-4 lg:row-start-2 lg:self-end">
        <p className="mb-3 text-xs tracking-wide text-muted uppercase">
          Featured product
        </p>
        <h2 className="text-4xl leading-none font-medium tracking-tight lg:text-5xl">
          {product.name}
        </h2>
        <p className="mt-4 max-w-sm text-pretty text-muted lg:text-lg">
          {product.description}
        </p>
        <p className="mt-6 mb-1 text-2xl font-medium lg:mt-10">
          {formatCents(product.priceCents)}
        </p>
        <ProductAvailability product={product} />
        <div className="mt-5 flex items-center gap-3">
          <AddToCart product={product} className="min-h-13 grow sm:max-w-56" />
        </div>
      </div>
    </article>
  );
}
