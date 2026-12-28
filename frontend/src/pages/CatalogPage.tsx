import { useSearchParams } from 'react-router';
import { useProducts } from '../api/products';
import { CategoryNav } from '../components/CategoryNav';
import { FeaturedProduct } from '../components/FeaturedProduct';
import { ProductCard } from '../components/ProductCard';
import { ProductsError } from '../components/ProductsError';
import { CatalogSkeleton } from '../components/Skeleton';
import { StatusMessage } from '../components/StatusMessage';
import {
  type Category,
  filterByCategory,
  findCategory,
} from '../lib/categories';

export function CatalogPage() {
  const [searchParams] = useSearchParams();
  const category = findCategory(searchParams.get('category'));

  return (
    <div className="xl:grid xl:min-h-[calc(100dvh-16rem)] xl:grid-cols-[13rem_1fr] xl:gap-12">
      <title>{`${category?.name ?? 'Workspace accessories'} | Deskform`}</title>
      <div className="-mx-4 -mt-4 mb-8 sm:-mx-8 lg:-mx-12 lg:-mt-8 xl:mx-0 xl:-mt-14 xl:-mb-28 xl:border-r xl:border-line xl:pt-14">
        <CategoryNav activeSlug={category?.slug} />
      </div>
      <div className="min-w-0">
        <h1 className="sr-only">{category?.name ?? 'All products'}</h1>
        <ProductList category={category} />
      </div>
    </div>
  );
}

interface ProductListProps {
  category: Category | undefined;
}

function ProductList({ category }: ProductListProps) {
  const { data: products, isPending, refetch } = useProducts();

  if (isPending) {
    return <CatalogSkeleton label="Loading products" />;
  }
  if (!products) {
    return <ProductsError onRetry={() => void refetch()} />;
  }

  const [featured, ...others] = filterByCategory(products, category);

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
