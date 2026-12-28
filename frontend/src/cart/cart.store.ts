import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product } from '../api/products';
import { countUnits } from './build-cart';
import { parseCartLines, type CartLine } from './cart-line';

interface CartState {
  lines: CartLine[];
  add: (product: Product, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  acceptPrice: (productId: string, priceCents: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  removeOrdered: (items: Pick<CartLine, 'productId' | 'quantity'>[]) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],

      add: ({ id, priceCents }, quantity = 1) =>
        set(({ lines }) => {
          const existing = lines.find((line) => line.productId === id);
          return {
            lines: existing
              ? updateLine(lines, id, {
                  quantity: existing.quantity + quantity,
                  seenPriceCents: priceCents,
                })
              : [
                  ...lines,
                  { productId: id, quantity, seenPriceCents: priceCents },
                ],
          };
        }),

      setQuantity: (productId, quantity) =>
        set(({ lines }) => ({
          lines: updateLine(lines, productId, { quantity }),
        })),

      acceptPrice: (productId, priceCents) =>
        set(({ lines }) => ({
          lines: updateLine(lines, productId, { seenPriceCents: priceCents }),
        })),

      remove: (productId) =>
        set(({ lines }) => ({
          lines: lines.filter((line) => line.productId !== productId),
        })),

      clear: () => set({ lines: [] }),

      // Takes out only the ordered units: the cart may have grown meanwhile,
      // here or in another tab.
      removeOrdered: (items) => {
        void useCartStore.persist.rehydrate();
        const ordered = new Map(
          items.map(({ productId, quantity }) => [productId, quantity]),
        );
        set(({ lines }) => ({
          lines: lines
            .map((line) => ({
              ...line,
              quantity: line.quantity - (ordered.get(line.productId) ?? 0),
            }))
            .filter((line) => line.quantity > 0),
        }));
      },
    }),
    {
      name: 'cart',
      partialize: ({ lines }) => ({ lines }),
      merge: (saved, current) => ({ ...current, lines: parseCartLines(saved) }),
    },
  ),
);

// Without this, a second tab could order again a cart that was already ordered.
export function syncCartBetweenTabs(): void {
  window.addEventListener('storage', ({ key }) => {
    if (key === 'cart') {
      void useCartStore.persist.rehydrate();
    }
  });
}

export function selectItemCount({ lines }: CartState): number {
  return countUnits(lines);
}

export function useQuantityInCart(productId: string): number {
  return useCartStore(
    ({ lines }) =>
      lines.find((line) => line.productId === productId)?.quantity ?? 0,
  );
}

function updateLine(
  lines: CartLine[],
  productId: string,
  changes: Partial<CartLine>,
): CartLine[] {
  return lines.map((line) =>
    line.productId === productId ? { ...line, ...changes } : line,
  );
}
