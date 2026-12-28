import { Button } from './Button';
import { StatusMessage } from './StatusMessage';

interface ProductsErrorProps {
  onRetry: () => void;
}

export function ProductsError({ onRetry }: ProductsErrorProps) {
  return (
    <StatusMessage
      role="alert"
      title={<p>Products could not be loaded</p>}
      description="Check your connection, then try again."
      action={<Button onClick={onRetry}>Try again</Button>}
    />
  );
}
