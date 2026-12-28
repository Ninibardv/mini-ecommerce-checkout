import { Injectable } from '@nestjs/common';
import { Product } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type ProductResponse = Pick<
  Product,
  'id' | 'name' | 'description' | 'imageUrl' | 'priceCents' | 'stock'
>;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<ProductResponse[]> {
    return this.prisma.product.findMany({
      select: {
        id: true,
        name: true,
        description: true,
        imageUrl: true,
        priceCents: true,
        stock: true,
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
  }
}
