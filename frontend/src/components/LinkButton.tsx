import { Link, type LinkProps } from 'react-router';

export function LinkButton(props: Omit<LinkProps, 'className'>) {
  return (
    <Link
      className="inline-flex min-h-11 items-center rounded-lg bg-ink px-5 text-sm font-medium text-white transition-[background-color] hover:bg-graphite"
      {...props}
    />
  );
}
