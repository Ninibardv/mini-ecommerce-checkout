import type { ReactNode } from 'react';

interface StatusMessageProps {
  title: string;
  children?: ReactNode;
  role?: 'status' | 'alert';
}

export function StatusMessage({ title, children, role }: StatusMessageProps) {
  return (
    <div role={role} className="max-w-md py-12">
      <p className="text-xl font-semibold">{title}</p>
      {children}
    </div>
  );
}
