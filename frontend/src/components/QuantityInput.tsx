import { Button } from './Button';
import { MinusIcon, PlusIcon } from './icons';

interface QuantityInputProps {
  productName: string;
  quantity: number;
  max: number;
  onChange: (quantity: number) => void;
  isCompact?: boolean;
  className?: string;
}

export function QuantityInput({
  productName,
  quantity,
  max,
  onChange,
  isCompact = false,
  className = '',
}: QuantityInputProps) {
  return (
    <div
      role="group"
      aria-label={`Quantity of ${productName}`}
      className={`inline-flex items-center ${className}`}
    >
      <Button
        variant={isCompact ? 'roundSmall' : 'round'}
        aria-label={`Decrease quantity of ${productName}`}
        disabled={quantity <= 1}
        onClick={() => onChange(quantity - 1)}
      >
        <MinusIcon />
      </Button>
      <span
        aria-live="polite"
        className={`text-center font-medium ${isCompact ? 'min-w-6 text-sm' : 'min-w-9'}`}
      >
        {quantity}
      </span>
      <Button
        variant={isCompact ? 'roundSmall' : 'round'}
        aria-label={`Increase quantity of ${productName}`}
        disabled={quantity >= max}
        onClick={() => onChange(quantity + 1)}
      >
        <PlusIcon />
      </Button>
    </div>
  );
}
