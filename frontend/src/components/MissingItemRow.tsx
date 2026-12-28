import type { CartLine } from '../cart/cart-line';
import { formatItemCount } from '../lib/plural';
import { Button } from './Button';
import { CloseIcon, WarningIcon } from './icons';

interface MissingItemRowProps {
  line: CartLine;
  onRemove: (productId: string) => void;
}

export function MissingItemRow({ line, onRemove }: MissingItemRowProps) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-line p-3 min-[23rem]:gap-4 sm:gap-6 sm:rounded-3xl sm:pr-5">
      <div className="grid aspect-square w-16 shrink-0 place-items-center rounded-xl bg-tile text-muted min-[23rem]:w-24 sm:w-28 sm:rounded-2xl">
        <WarningIcon />
      </div>
      <div className="grow">
        <p className="leading-snug font-medium sm:text-lg">
          This product is no longer sold
        </p>
        <p className="mt-1 text-sm text-muted">
          {formatItemCount(line.quantity)}, not included in the total. Remove it
          to continue.
        </p>
      </div>
      <Button
        variant="icon"
        className="text-danger max-sm:-mr-1"
        aria-label="Remove product that is no longer sold"
        onClick={() => onRemove(line.productId)}
      >
        <CloseIcon />
      </Button>
    </li>
  );
}
