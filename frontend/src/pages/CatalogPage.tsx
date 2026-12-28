import { useProducts } from '../api/products';
import { FeaturedProduct } from '../components/FeaturedProduct';
import { ProductCard } from '../components/ProductCard';
import { ProductsError } from '../components/ProductsError';
import { CatalogSkeleton } from '../components/Skeleton';
import { StatusMessage } from '../components/StatusMessage';

export function CatalogPage() {
  return (
    <>
      <title>Workspace accessories | Deskform</title>
      <h1 className="mb-8 max-w-xl text-lg text-balance text-muted lg:mb-12 lg:text-xl">
        Workspace and technology accessories for a clear desk
      </h1>
      <ProductList />
    </>
  );
}

function ProductList() {
  const { data: products, isPending, refetch } = useProducts();

  if (isPending) {
    return <CatalogSkeleton label="Loading products" />;
  }
  if (!products) {
    return <ProductsError onRetry={() => void refetch()} />;
  }

  const [featured, ...others] = products;

  if (!featured) {
    return <StatusMessage title={<p>No products yet</p>} />;
  }

  // On large screens the first row has three products and later rows have four.
  // On small screens a single product in the last row takes the full width.
  return (
    <>
      <FeaturedProduct product={featured} />
      <ul className="mt-16 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-8 lg:mt-24 lg:grid-cols-12 lg:gap-y-20">
        {others.map((product, index) => (
          <li
            key={product.id}
            className={`group max-lg:last:odd:col-span-2 ${index < 3 ? 'lg:col-span-4' : 'lg:col-span-3'}`}
          >
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </>
  );
}
