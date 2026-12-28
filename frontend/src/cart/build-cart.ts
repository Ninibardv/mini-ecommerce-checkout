import type { Product } from '../api/products';
import { MAX_QUANTITY, type CartLine } from './cart-line';

export interface CartItem {
  line: CartLine;
  product: Product;
  lineTotalCents: number;
  exceedsStock: boolean;
  priceChanged: boolean;
}

export interface Cart {
  items: CartItem[];
  missingLines: CartLine[];
  itemCount: number;
  subtotalCents: number;
  totalCents: number;
}

export function buildCart(lines: CartLine[], products: Product[]): Cart {
  const productsById = new Map(
    products.map((product) => [product.id, product]),
  );
  const items: CartItem[] = [];
  const missingLines: CartLine[] = [];

  for (const line of lines) {
    const product = productsById.get(line.productId);
    if (!product) {
      missingLines.push(line);
      continue;
    }
    items.push({
      line,
      product,
      lineTotalCents: product.priceCents * line.quantity,
      exceedsStock: line.quantity > product.stock,
      priceChanged: line.seenPriceCents !== product.priceCents,
    });
  }

  const subtotalCents = items.reduce(
    (sum, item) => sum + item.lineTotalCents,
    0,
  );

  return {
    items,
    missingLines,
    itemCount: items.reduce((count, { line }) => count + line.quantity, 0),
    subtotalCents,
    totalCents: subtotalCents,
  };
}

export function getMaxQuantity(product: Product): number {
  return Math.min(product.stock, MAX_QUANTITY);
}
