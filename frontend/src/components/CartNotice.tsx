import type { ReactNode } from 'react';
import { Button } from './Button';
import { WarningIcon } from './icons';

interface CartNoticeProps {
  productName: string;
  children: ReactNode;
  action?: { label: string; onClick: () => void };
}

export function CartNotice({ productName, children, action }: CartNoticeProps) {
  return (
    <div
      role="status"
      className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl bg-tile p-3 pl-4 text-sm"
    >
      <p className="flex min-h-11 items-center gap-3 font-medium">
        <WarningIcon />
        <span>{children}</span>
      </p>
      {action && (
        <Button
          variant="outline"
          className="max-sm:w-full"
          onClick={action.onClick}
        >
          {action.label} <span className="sr-only">{productName}</span>
        </Button>
      )}
    </div>
  );
}
