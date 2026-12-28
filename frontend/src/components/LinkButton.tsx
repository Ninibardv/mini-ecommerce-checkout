import { Link, type LinkProps } from 'react-router';

interface LinkButtonProps extends LinkProps {
  className?: string;
}

export function LinkButton({ className = '', ...props }: LinkButtonProps) {
  return (
    <Link
      className={`inline-flex min-h-11 items-center justify-center rounded-lg bg-ink px-5 text-sm font-medium text-white transition-[background-color] hover:bg-graphite ${className}`}
      {...props}
    />
  );
}
