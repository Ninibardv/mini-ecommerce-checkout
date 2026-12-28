import { useRef, useState } from 'react';
import { useCancelOrder } from '../api/orders';
import { Button } from './Button';

interface CancelOrderProps {
  orderId: string;
  token: string;
}

export function CancelOrder({ orderId, token }: CancelOrderProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelOrder = useCancelOrder(orderId, token);

  function handleKeep() {
    setIsConfirming(false);
    triggerRef.current?.focus();
  }

  return (
    <div>
      <Button
        ref={triggerRef}
        variant="outline"
        aria-expanded={isConfirming}
        className="min-h-13 w-full"
        onClick={() => setIsConfirming(true)}
      >
        Cancel order
      </Button>
      {isConfirming && (
        <div className="mt-4 rounded-xl bg-white p-4 text-sm">
          <p>Cancel this order? You cannot undo this.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              disabled={cancelOrder.isPending}
              onClick={() => cancelOrder.mutate()}
            >
              {cancelOrder.isPending ? 'Cancelling…' : 'Yes, cancel it'}
            </Button>
            <Button
              variant="outline"
              disabled={cancelOrder.isPending}
              onClick={handleKeep}
            >
              Keep order
            </Button>
          </div>
          <p role="alert" className={cancelOrder.isError ? 'mt-3' : ''}>
            {cancelOrder.isError &&
              'We could not confirm the cancellation. Trying again is safe.'}
          </p>
        </div>
      )}
    </div>
  );
}
