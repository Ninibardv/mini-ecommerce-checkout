import type { ReactNode } from 'react';
import { formatCents } from '../lib/money';
import { formatItemCount } from '../lib/plural';

interface SummaryPanelProps {
  itemCount: number;
  unavailableCount?: number;
  subtotalCents: number;
  totalCents: number;
  children: ReactNode;
}

export function SummaryPanel({
  itemCount,
  unavailableCount = 0,
  subtotalCents,
  totalCents,
  children,
}: SummaryPanelProps) {
  return (
    <section
      aria-labelledby="summary-heading"
      className="rounded-3xl bg-tile p-6 sm:p-8 xl:sticky xl:top-32 xl:col-start-2 xl:row-span-2 xl:row-start-1"
    >
      <h2 id="summary-heading" className="text-xl font-medium">
        Order summary
      </h2>
      <dl className="mt-6 space-y-3">
        <div className="flex justify-between gap-4">
          <dt>Subtotal ({formatItemCount(itemCount)})</dt>
          <dd>{formatCents(subtotalCents)}</dd>
        </div>
        {unavailableCount > 0 && (
          <div className="flex justify-between gap-4 text-muted">
            <dt>Unavailable ({formatItemCount(unavailableCount)})</dt>
            <dd className="whitespace-nowrap">Not included</dd>
          </div>
        )}
        <div className="mt-6 flex items-baseline justify-between gap-4 border-t border-ink pt-5">
          <dt className="font-medium">Total</dt>
          <dd className="text-3xl font-medium tracking-tight">
            {formatCents(totalCents)}
          </dd>
        </div>
      </dl>
      <div className="mt-8">{children}</div>
    </section>
  );
}
