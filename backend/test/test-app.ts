import { INestApplication } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Server } from 'node:http';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

export async function createTestApp(): Promise<INestApplication<Server>> {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = module.createNestApplication<NestExpressApplication>();
  setupApp(app);
  // Parallel requests need one server that is already listening.
  await app.listen(0, '127.0.0.1');
  return app;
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
