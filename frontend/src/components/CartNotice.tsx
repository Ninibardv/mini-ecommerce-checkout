import type { ReactNode } from 'react';
import { Button } from './Button';

interface CartNoticeProps {
  productName: string;
  children: ReactNode;
  action?: { label: string; onClick: () => void };
}

export function CartNotice({ productName, children, action }: CartNoticeProps) {
  return (
    <div
      role="status"
      className="mt-3 flex flex-wrap items-center justify-between gap-x-4 rounded-md bg-notice px-3 py-1 text-sm text-notice-ink"
    >
      <p className="py-2">{children}</p>
      {action && (
        <Button variant="text" onClick={action.onClick}>
          {action.label} <span className="sr-only">{productName}</span>
        </Button>
      )}
    </div>
  );
}
