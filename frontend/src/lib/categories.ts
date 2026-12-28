import type { Product } from '../api/products';

export interface Category {
  slug: string;
  name: string;
  productIds: readonly string[];
}

// The API has no category field, so products are assigned here by id.
// A product that is not listed appears only under "All products".
export const categories: readonly Category[] = [
  {
    slug: 'keyboards-and-mice',
    name: 'Keyboards and mice',
    productIds: [
      '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0001',
      '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0002',
    ],
  },
  {
    slug: 'desk-essentials',
    name: 'Desk essentials',
    productIds: [
      '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0003',
      '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0004',
      '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0007',
    ],
  },
  {
    slug: 'audio',
    name: 'Audio',
    productIds: ['6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0005'],
  },
  {
    slug: 'power-and-hubs',
    name: 'Power and hubs',
    productIds: [
      '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0006',
      '6f1d3c52-0c1e-4b57-9a35-1f0f4a7f0008',
    ],
  },
];

export function findCategory(slug: string | null): Category | undefined {
  return categories.find((category) => category.slug === slug);
}

export function filterByCategory(
  products: Product[],
  category: Category | undefined,
): Product[] {
  return category
    ? products.filter((product) => category.productIds.includes(product.id))
    : products;
}
