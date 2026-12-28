import type { Product } from '../api/products';
import { MAX_QUANTITY, type CartLine } from './cart-line';

export interface CartItem {
  line: CartLine;
  product: Product;
  lineTotalCents: number;
  isOutOfStock: boolean;
  exceedsStock: boolean;
  priceChanged: boolean;
}

export interface Cart {
  items: CartItem[];
  // Lines whose product is no longer in the catalog.
  missingLines: CartLine[];
  // Counts units. Unavailable units are not part of the totals.
  availableCount: number;
  unavailableCount: number;
  subtotalCents: number;
  totalCents: number;
  // The customer has to resolve something before ordering.
  hasProblems: boolean;
}

export function buildCart(lines: CartLine[], products: Product[]): Cart {
  const productsById = new Map(
    products.map((product) => [product.id, product]),
  );
  const items: CartItem[] = [];
  const missingLines: CartLine[] = [];

  for (const line of lines) {
    const product = productsById.get(line.productId);
    if (product) {
      items.push(buildCartItem(line, product));
    } else {
      missingLines.push(line);
    }
  }

  const availableItems = items.filter((item) => !item.isOutOfStock);
  const availableCount = countUnits(availableItems.map(({ line }) => line));
  const subtotalCents = availableItems.reduce(
    (sum, item) => sum + item.lineTotalCents,
    0,
  );

  return {
    items,
    missingLines,
    availableCount,
    unavailableCount: countUnits(lines) - availableCount,
    subtotalCents,
    totalCents: subtotalCents,
    hasProblems:
      missingLines.length > 0 ||
      items.some(
        (item) => item.isOutOfStock || item.exceedsStock || item.priceChanged,
      ),
  };
}

export function countUnits(lines: Pick<CartLine, 'quantity'>[]): number {
  return lines.reduce((count, line) => count + line.quantity, 0);
}

export function getMaxQuantity(product: Product): number {
  return Math.min(product.stock, MAX_QUANTITY);
}

function buildCartItem(line: CartLine, product: Product): CartItem {
  const isOutOfStock = product.stock === 0;

  return {
    line,
    product,
    lineTotalCents: product.priceCents * line.quantity,
    isOutOfStock,
    exceedsStock: !isOutOfStock && line.quantity > product.stock,
    priceChanged: line.seenPriceCents !== product.priceCents,
  };
}
