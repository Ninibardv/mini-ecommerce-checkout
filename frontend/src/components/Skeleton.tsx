interface SkeletonProps {
  label: string;
}

const block = 'bg-tile motion-safe:animate-pulse';

export function CatalogSkeleton({ label }: SkeletonProps) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-8">
        <div className={`h-4 w-64 rounded-lg lg:hidden ${block}`} />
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
      <div className="space-y-4">
        <div className={`h-34 rounded-3xl ${block}`} />
        <div className={`h-34 rounded-3xl ${block}`} />
      </div>
    </div>
  );
}
