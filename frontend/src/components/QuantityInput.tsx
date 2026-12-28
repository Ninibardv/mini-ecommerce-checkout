import { Button } from './Button';
import { MinusIcon, PlusIcon } from './icons';

interface QuantityInputProps {
  productName: string;
  quantity: number;
  max: number;
  onChange: (quantity: number) => void;
}

export function QuantityInput({
  productName,
  quantity,
  max,
  onChange,
}: QuantityInputProps) {
  return (
    <div
      role="group"
      aria-label={`Quantity of ${productName}`}
      className="inline-flex items-center"
    >
      <Button
        variant="round"
        aria-label={`Decrease quantity of ${productName}`}
        disabled={quantity <= 1}
        onClick={() => onChange(quantity - 1)}
      >
        <MinusIcon />
      </Button>
      <span aria-live="polite" className="min-w-9 text-center font-medium">
        {quantity}
      </span>
      <Button
        variant="round"
        aria-label={`Increase quantity of ${productName}`}
        disabled={quantity >= max}
        onClick={() => onChange(quantity + 1)}
      >
        <PlusIcon />
      </Button>
    </div>
  );
}
