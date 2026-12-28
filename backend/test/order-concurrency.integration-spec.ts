import { INestApplication } from '@nestjs/common';
import { Server } from 'node:http';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  createCredentials,
  orderId,
  OrderRequest,
  postOrder,
} from './order-requests';
import { clearDatabase, createTestApp, productData } from './test-app';

// Stock is reserved in ascending id order: the mug first, then the lamp.
const MUG_ID = '00000000-0000-4000-8000-00000000000a';
const LAMP_ID = '00000000-0000-4000-8000-00000000000b';

describe('Order idempotency and concurrency', () => {
  let app: INestApplication<Server>;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await clearDatabase(prisma);
    await prisma.product.createMany({
      data: [
        { ...productData, id: MUG_ID, name: 'Mug', priceCents: 1000, stock: 5 },
        {
          ...productData,
          id: LAMP_ID,
          name: 'Lamp',
          priceCents: 2500,
          stock: 5,
        },
      ],
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  const stockOf = async (id: string) =>
    (await prisma.product.findUniqueOrThrow({ where: { id } })).stock;

  const mugOrder: OrderRequest = {
    items: [{ productId: MUG_ID, quantity: 1 }],
    expectedTotalCents: 1000,
  };
  const mixedOrder: OrderRequest = {
    items: [
      { productId: MUG_ID, quantity: 1 },
      { productId: LAMP_ID, quantity: 1 },
    ],
    expectedTotalCents: 3500,
  };
  const reversedOrder: OrderRequest = {
    ...mixedOrder,
    items: mixedOrder.items.toReversed(),
  };

  const setMug = (data: { stock?: number; priceCents?: number }) =>
    prisma.product.update({ where: { id: MUG_ID }, data });

  describe('idempotency', () => {
    it('returns the original order even if stock and price changed', async () => {
      const credentials = createCredentials();
      const first = await postOrder(app, mugOrder, credentials).expect(201);
      await setMug({ stock: 0, priceCents: 9999 });

      const second = await postOrder(app, mugOrder, credentials).expect(201);

      expect(second.body).toEqual(first.body);
      expect(await prisma.order.count()).toBe(1);
      expect(await stockOf(MUG_ID)).toBe(0);
    });

    it('treats the same cart in another order as the same request', async () => {
      const credentials = createCredentials();
      const first = await postOrder(app, mixedOrder, credentials).expect(201);

      const second = await postOrder(app, reversedOrder, {
        ...credentials,
        key: credentials.key.toUpperCase(),
      }).expect(201);

      expect(second.body).toEqual(first.body);
      expect(await prisma.order.count()).toBe(1);
      expect(await stockOf(MUG_ID)).toBe(4);
    });

    it.each<[string, OrderRequest]>([
      [
        'quantity',
        { ...mugOrder, items: [{ productId: MUG_ID, quantity: 2 }] },
      ],
      [
        'product',
        { ...mugOrder, items: [{ productId: LAMP_ID, quantity: 1 }] },
      ],
      ['number of products', { ...mugOrder, items: mixedOrder.items }],
      ['expected total', { ...mugOrder, expectedTotalCents: 999 }],
    ])('rejects a used key with a different %s', async (_name, body) => {
      const credentials = createCredentials();
      await postOrder(app, mugOrder, credentials).expect(201);

      const response = await postOrder(app, body, credentials).expect(409);

      expect(response.body).toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
      expect(await prisma.order.count()).toBe(1);
      expect(await stockOf(MUG_ID)).toBe(4);
      expect(await stockOf(LAMP_ID)).toBe(5);
    });

    it('rejects a used key with another token and hides the order', async () => {
      const { key, token } = createCredentials();
      const first = await postOrder(app, mugOrder, { key, token }).expect(201);

      const response = await postOrder(app, mugOrder, {
        key,
        token: createCredentials().token,
      }).expect(409);

      expect(response.body).toEqual({
        statusCode: 409,
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'The Idempotency-Key was already used for a different request',
      });
      expect(response.text).not.toContain(orderId(first));
    });

    it('allows the key again after a failed attempt', async () => {
      const credentials = createCredentials();
      await setMug({ stock: 0 });
      await postOrder(app, mugOrder, credentials).expect(409);
      await setMug({ stock: 1 });

      await postOrder(app, mugOrder, credentials).expect(201);

      expect(await stockOf(MUG_ID)).toBe(0);
    });
  });

  describe('concurrency', () => {
    const countStatuses = (responses: { status: number }[], status: number) =>
      responses.filter((response) => response.status === status).length;

    it('sells exactly the available stock to parallel buyers', async () => {
      const responses = await Promise.all(
        Array.from({ length: 20 }, () => postOrder(app, mugOrder)),
      );

      expect(countStatuses(responses, 201)).toBe(5);
      expect(countStatuses(responses, 409)).toBe(15);
      expect(await stockOf(MUG_ID)).toBe(0);
      expect(await prisma.order.count()).toBe(5);
    });

    it('does not deadlock when carts list products in opposite order', async () => {
      await prisma.product.updateMany({ data: { stock: 20 } });

      const responses = await Promise.all(
        Array.from({ length: 20 }, (_, index) =>
          postOrder(app, index % 2 === 0 ? mixedOrder : reversedOrder),
        ),
      );

      expect(countStatuses(responses, 201)).toBe(20);
      expect(await stockOf(MUG_ID)).toBe(0);
      expect(await stockOf(LAMP_ID)).toBe(0);
    });

    it('creates one order for parallel requests with one key', async () => {
      await setMug({ stock: 1 });
      const credentials = createCredentials();

      const responses = await Promise.all(
        Array.from({ length: 10 }, () => postOrder(app, mugOrder, credentials)),
      );

      expect(countStatuses(responses, 201)).toBe(10);
      expect(new Set(responses.map(orderId)).size).toBe(1);
      expect(await prisma.order.count()).toBe(1);
      expect(await stockOf(MUG_ID)).toBe(0);
    });

    it('accepts one token when parallel requests share a key', async () => {
      const { key } = createCredentials();

      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          postOrder(app, mugOrder, { key, token: createCredentials().token }),
        ),
      );

      expect(countStatuses(responses, 201)).toBe(1);
      expect(countStatuses(responses, 409)).toBe(4);
      expect(await stockOf(MUG_ID)).toBe(4);
    });
  });
});
