import type { ReactNode } from 'react';

interface StatusMessageProps {
  title: ReactNode;
  description?: string;
  action?: ReactNode;
  role?: 'alert';
}

export function StatusMessage({
  title,
  description,
  action,
  role,
}: StatusMessageProps) {
  return (
    <div
      role={role}
      className="grid items-end gap-6 rounded-2xl bg-tile p-6 pt-24 sm:p-10 sm:pt-40 lg:grid-cols-[1fr_auto]"
    >
      <div>
        <div className="text-3xl font-medium tracking-tight text-balance lg:text-5xl">
          {title}
        </div>
        {description && <p className="mt-3 text-muted">{description}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
