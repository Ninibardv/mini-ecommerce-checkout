import { Link, type LinkProps } from 'react-router';

export function TextLink(props: Omit<LinkProps, 'className'>) {
  return (
    <Link
      className="mt-2 flex min-h-11 items-center justify-center text-sm font-medium underline underline-offset-4 hover:text-muted"
      {...props}
    />
  );
}
