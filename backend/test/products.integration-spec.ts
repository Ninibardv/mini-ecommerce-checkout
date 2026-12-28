import { INestApplication } from '@nestjs/common';
import { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { clearDatabase, createTestApp, productData } from './test-app';

describe('GET /api/products', () => {
  let app: INestApplication<Server>;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await clearDatabase(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns an empty list when there are no products', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/products')
      .expect(200);

    expect(response.body).toEqual([]);
  });

  it('does not name the server framework', async () => {
    const response = await request(app.getHttpServer()).get('/api/products');

    expect(response.headers).not.toHaveProperty('x-powered-by');
  });

  it('returns the public fields of all products sorted by name', async () => {
    const mug = await prisma.product.create({ data: productData });
    const lamp = await prisma.product.create({
      data: { ...productData, name: 'Lamp', stock: 0 },
    });

    const response = await request(app.getHttpServer())
      .get('/api/products')
      .expect(200);

    expect(response.body).toEqual([
      { ...productData, id: lamp.id, name: 'Lamp', stock: 0 },
      { ...productData, id: mug.id },
    ]);
  });
});
