import { Link } from 'react-router';

export function CartBanner() {
  return (
    <aside
      aria-label="More products"
      className="relative overflow-hidden rounded-3xl bg-ink px-6 py-10 text-center text-white"
    >
      <img
        src="/banner/keyboard.webp"
        alt=""
        width={900}
        height={900}
        className="absolute top-1/2 -left-32 w-72 -translate-y-1/2 max-sm:hidden lg:-left-12 lg:w-80"
      />
      <img
        src="/banner/charger.webp"
        alt=""
        width={900}
        height={900}
        className="absolute top-1/2 -right-16 w-72 -translate-y-1/2 max-sm:hidden lg:-right-6"
      />
      <div className="relative">
        <h2 className="mx-auto max-w-56 text-xl leading-tight font-medium text-balance">
          Complete the rest of your desk
        </h2>
        <p className="mt-2 text-sm text-white/70">Sound, light and power</p>
        <Link
          to="/"
          className="mt-5 inline-flex min-h-11 items-center rounded-lg border border-white px-5 text-sm font-medium outline-white transition-[background-color,color] hover:bg-white hover:text-ink"
        >
          Shop now
        </Link>
      </div>
    </aside>
  );
}
