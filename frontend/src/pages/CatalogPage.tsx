import { useProducts } from '../api/products';
import { ProductCard } from '../components/ProductCard';
import { ProductsError } from '../components/ProductsError';
import { StatusMessage } from '../components/StatusMessage';

export function CatalogPage() {
  return (
    <>
      <title>Products | Mini Checkout</title>
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Products</h1>
      <ProductList />
    </>
  );
}

function ProductList() {
  const { data: products, isPending, refetch } = useProducts();

  if (isPending) {
    return <StatusMessage role="status" title="Loading products…" />;
  }
  if (!products) {
    return <ProductsError onRetry={() => void refetch()} />;
  }
  if (products.length === 0) {
    return <StatusMessage title="No products yet" />;
  }

  return (
    <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
