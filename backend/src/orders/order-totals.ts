export interface PricedItem {
  unitPriceCents: number;
  quantity: number;
}

export function calculateLineTotalCents(item: PricedItem): number {
  return item.unitPriceCents * item.quantity;
}

export function calculateSubtotalCents(items: PricedItem[]): number {
  return items.reduce((sum, item) => sum + calculateLineTotalCents(item), 0);
}
