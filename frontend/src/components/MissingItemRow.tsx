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
    <li className="flex items-center gap-4 border-b border-line py-6 sm:gap-6">
      <div className="grid aspect-square w-24 shrink-0 place-items-center rounded-xl bg-tile text-muted sm:w-28">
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
        className="max-sm:-mr-3"
        aria-label="Remove product that is no longer sold"
        onClick={() => onRemove(line.productId)}
      >
        <CloseIcon />
      </Button>
    </li>
  );
}
