export interface CartLine {
  productId: string;
  quantity: number;
  // Used only to tell the customer about a price change, never to calculate.
  seenPriceCents: number;
}

export const MAX_QUANTITY = 99;

const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

// localStorage can be edited or damaged, so keep only the lines that are valid.
export function parseCartLines(saved: unknown): CartLine[] {
  if (!isRecord(saved) || !Array.isArray(saved.lines)) {
    return [];
  }

  const linesById = new Map<string, CartLine>();
  for (const line of saved.lines) {
    if (isCartLine(line) && !linesById.has(line.productId)) {
      const { productId, quantity, seenPriceCents } = line;
      linesById.set(productId, { productId, quantity, seenPriceCents });
    }
  }
  return [...linesById.values()];
}

function isCartLine(value: unknown): value is CartLine {
  return (
    isRecord(value) &&
    typeof value.productId === 'string' &&
    UUID_PATTERN.test(value.productId) &&
    isPositiveInteger(value.quantity) &&
    value.quantity <= MAX_QUANTITY &&
    isPositiveInteger(value.seenPriceCents)
  );
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
