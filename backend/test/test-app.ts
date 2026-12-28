import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Server } from 'node:http';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

export async function createTestApp(): Promise<INestApplication<Server>> {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = module.createNestApplication<INestApplication<Server>>();
  setupApp(app);
  return app.init();
}

export async function clearDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$executeRaw`TRUNCATE order_items, orders, products`;
}

export const productData = {
  name: 'Mug',
  description: 'A mug',
  imageUrl: '/products/mug.svg',
  priceCents: 1299,
  stock: 5,
};
