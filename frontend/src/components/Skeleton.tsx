interface SkeletonProps {
  label: string;
}

const block = 'bg-tile motion-safe:animate-pulse';

export function CatalogSkeleton({ label }: SkeletonProps) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="hidden space-y-4 self-end lg:col-span-4 lg:block">
          <div className={`h-14 rounded-lg ${block}`} />
          <div className={`h-5 w-3/4 rounded-lg ${block}`} />
          <div className={`h-13 w-56 rounded-lg ${block}`} />
        </div>
        <div
          className={`aspect-square rounded-2xl sm:aspect-[4/3] lg:col-span-8 lg:aspect-[4/3] ${block}`}
        />
      </div>
    </div>
  );
}

export function CartSkeleton({ label }: SkeletonProps) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div className="grid gap-10 lg:grid-cols-[1fr_24rem] lg:gap-16">
        <div className="space-y-6">
          <div className={`h-28 rounded-xl ${block}`} />
          <div className={`h-28 rounded-xl ${block}`} />
        </div>
        <div className={`h-72 rounded-2xl ${block}`} />
      </div>
    </div>
  );
}
