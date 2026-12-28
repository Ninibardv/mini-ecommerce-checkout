import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Server } from 'node:http';
import { PrismaService } from '../src/prisma/prisma.service';
import { clearDatabase, createTestApp, productData } from './test-app';

describe('Database constraints', () => {
  let app: INestApplication<Server>;
  let prisma: PrismaService;
  let productId: string;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await clearDatabase(prisma);
    ({ id: productId } = await prisma.product.create({ data: productData }));
  });

  afterAll(async () => {
    await app.close();
  });

  const orderData = () => ({
    subtotalCents: 1299,
    totalCents: 1299,
    idempotencyKey: randomUUID(),
    accessTokenHash: 'a'.repeat(64),
  });

  const itemData = () => ({
    productId,
    productName: 'Mug',
    unitPriceCents: 1299,
    quantity: 1,
  });

  it.each([
    ['products_price_cents_check', { priceCents: 0 }],
    ['products_price_cents_check', { priceCents: 1_000_001 }],
    ['products_stock_check', { stock: -1 }],
  ])('%s rejects %j', async (constraint, change) => {
    await expect(
      prisma.product.create({ data: { ...productData, ...change } }),
    ).rejects.toThrow(constraint);
  });

  it.each([
    ['orders_subtotal_cents_check', { subtotalCents: -1 }],
    ['orders_total_cents_check', { totalCents: -1 }],
    ['orders_access_token_hash_check', { accessTokenHash: 'A'.repeat(43) }],
  ])('%s rejects %j', async (constraint, change) => {
    await expect(
      prisma.order.create({ data: { ...orderData(), ...change } }),
    ).rejects.toThrow(constraint);
  });

  it.each([
    ['order_items_quantity_check', { quantity: 0 }],
    ['order_items_unit_price_cents_check', { unitPriceCents: 0 }],
  ])('%s rejects %j', async (constraint, change) => {
    await expect(
      prisma.order.create({
        data: {
          ...orderData(),
          items: { create: { ...itemData(), ...change } },
        },
      }),
    ).rejects.toThrow(constraint);
  });

  it('rejects a second order with the same idempotency key', async () => {
    const data = orderData();
    await prisma.order.create({ data });

    await expect(prisma.order.create({ data })).rejects.toMatchObject({
      code: 'P2002',
    });
  });

  it('rejects the same product twice in one order', async () => {
    await expect(
      prisma.order.create({
        data: { ...orderData(), items: { create: [itemData(), itemData()] } },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('prevents deleting a product that was ordered', async () => {
    await prisma.order.create({
      data: { ...orderData(), items: { create: itemData() } },
    });

    await expect(
      prisma.product.delete({ where: { id: productId } }),
    ).rejects.toMatchObject({ code: 'P2003' });
  });

  it('deletes order items together with their order', async () => {
    const order = await prisma.order.create({
      data: { ...orderData(), items: { create: itemData() } },
    });

    await prisma.order.delete({ where: { id: order.id } });

    expect(await prisma.orderItem.count()).toBe(0);
  });
});
