import { Button } from './Button';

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
      className="flex items-center"
    >
      <Button
        variant="secondary"
        aria-label={`Decrease quantity of ${productName}`}
        disabled={quantity <= 1}
        onClick={() => onChange(quantity - 1)}
      >
        −
      </Button>
      <span
        aria-live="polite"
        className="min-w-12 text-center font-semibold tabular-nums"
      >
        {quantity}
      </span>
      <Button
        variant="secondary"
        aria-label={`Increase quantity of ${productName}`}
        disabled={quantity >= max}
        onClick={() => onChange(quantity + 1)}
      >
        +
      </Button>
    </div>
  );
}
