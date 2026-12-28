import type { Product } from '../api/products';
import { formatCents } from '../lib/money';
import { ProductPhoto } from './ProductPhoto';

interface OrderLineProps {
  // Missing when the product is no longer in the catalog.
  product: Product | undefined;
  name: string;
  quantity: number;
  // Missing for an unconfirmed order: current prices may differ from its own.
  price?: { unitCents: number; lineTotalCents: number };
}

export function OrderLine({ product, name, quantity, price }: OrderLineProps) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-line p-3 min-[23rem]:gap-4 sm:gap-6 sm:rounded-3xl sm:pr-6">
      <div className="w-16 shrink-0 min-[23rem]:w-20 sm:w-24">
        {product ? (
          <ProductPhoto
            product={product}
            isDimmed={false}
            className="aspect-square rounded-xl sm:rounded-2xl"
          />
        ) : (
          <div className="aspect-square rounded-xl bg-photo sm:rounded-2xl" />
        )}
      </div>
      <div className="grow">
        <h2 className="leading-snug font-medium sm:text-lg">{name}</h2>
        <p className="mt-1 text-sm text-muted">
          {price
            ? `${quantity} × ${formatCents(price.unitCents)}`
            : `Quantity ${quantity}`}
        </p>
      </div>
      {price && (
        <p className="font-medium sm:text-lg">
          {formatCents(price.lineTotalCents)}
        </p>
      )}
    </li>
  );
}
