import { Button } from './Button';
import { StatusMessage } from './StatusMessage';

interface ProductsErrorProps {
  onRetry: () => void;
}

export function ProductsError({ onRetry }: ProductsErrorProps) {
  return (
    <StatusMessage role="alert" title="Products could not be loaded">
      <p className="mt-2 mb-6 text-muted">
        Check your connection, then try again.
      </p>
      <Button onClick={onRetry}>Try again</Button>
    </StatusMessage>
  );
}
