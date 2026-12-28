import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <>
      <title>Page not found | Mini Checkout</title>
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:text-accent"
      >
        Browse products
      </Link>
    </>
  );
}
