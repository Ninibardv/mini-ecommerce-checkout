import type { Product } from '../api/products';
import { formatCents } from '../lib/money';
import { AddToCartButton } from './AddToCartButton';
import { ProductAvailability } from './ProductAvailability';
import { ProductPhoto } from './ProductPhoto';

interface FeaturedProductProps {
  product: Product;
}

export function FeaturedProduct({ product }: FeaturedProductProps) {
  return (
    <article className="grid gap-6 lg:grid-cols-12 lg:gap-8">
      <ProductPhoto
        product={product}
        className="aspect-square rounded-2xl sm:aspect-[4/3] lg:order-last lg:col-span-8 lg:aspect-[4/3]"
      />
      <div className="lg:col-span-4 lg:self-end">
        <h2 className="text-4xl leading-none font-medium tracking-tight lg:text-6xl">
          {product.name}
        </h2>
        <p className="mt-4 max-w-sm text-pretty text-muted lg:text-lg">
          {product.description}
        </p>
        <p className="mt-6 mb-1 text-2xl font-medium lg:mt-10">
          {formatCents(product.priceCents)}
        </p>
        <ProductAvailability product={product} />
        <AddToCartButton
          product={product}
          className="mt-5 min-h-13 w-full sm:w-56"
        />
      </div>
    </article>
  );
}
