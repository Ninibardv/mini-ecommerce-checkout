import { useQuery } from '@tanstack/react-query';
import { getJson } from './client';

export interface Product {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  priceCents: number;
  stock: number;
}

export function useProducts() {
  return useQuery({
    queryKey: ['products'],
    queryFn: () => getJson<Product[]>('/products'),
  });
}
