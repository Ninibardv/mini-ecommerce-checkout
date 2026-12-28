import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  cancelOrder,
  createCredentials,
  getOrder,
  orderId,
  OrderRequest,
  postOrder,
} from './order-requests';
import { clearDatabase, createTestApp, productData } from './test-app';

// Stock changes in ascending id order: the mug first, then the lamp.
const MUG_ID = '00000000-0000-4000-8000-00000000000a';
const LAMP_ID = '00000000-0000-4000-8000-00000000000b';

const cart: OrderRequest = {
  items: [
    { productId: MUG_ID, quantity: 2 },
    { productId: LAMP_ID, quantity: 1 },
  ],
  expectedTotalCents: 4500,
};

describe('POST /api/orders/:id/cancel', () => {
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

  const createOrder = async (body = cart) => {
    const credentials = createCredentials();
    const response = await postOrder(app, body, credentials).expect(201);
    return {
      ...credentials,
      id: orderId(response),
      body: response.body as object,
    };
  };

  const expectState = async (
    id: string,
    status: string,
    mugStock: number,
    lampStock: number,
  ) => {
    const order = await prisma.order.findUniqueOrThrow({ where: { id } });
    const products = await prisma.product.findMany({ orderBy: { id: 'asc' } });

    expect(order.status).toBe(status);
    expect(products.map(({ stock }) => stock)).toEqual([mugStock, lampStock]);
  };

  it('cancels the order and returns the stock of every product', async () => {
    const order = await createOrder();
    await expectState(order.id, 'CONFIRMED', 3, 4);

    const response = await cancelOrder(app, order.id, order.token).expect(200);

    expect(response.body).toEqual({ ...order.body, status: 'CANCELLED' });
    await expectState(order.id, 'CANCELLED', 5, 5);
    const saved = await getOrder(app, order.id, order.token).expect(200);
    expect(saved.body).toEqual(response.body);
  });

  it('adds to the current stock instead of restoring an old value', async () => {
    const order = await createOrder();
    await prisma.product.update({
      where: { id: MUG_ID },
      data: { stock: 10 },
    });

    await cancelOrder(app, order.id, order.token).expect(200);

    await expectState(order.id, 'CANCELLED', 12, 5);
  });

  it('returns stock only once when the order is cancelled again', async () => {
    const order = await createOrder();
    await cancelOrder(app, order.id, order.token).expect(200);

    const response = await cancelOrder(app, order.id, order.token).expect(409);

    expect(response.body).toEqual({
      statusCode: 409,
      code: 'ORDER_NOT_CANCELLABLE',
      message: 'The order is already cancelled',
    });
    await expectState(order.id, 'CANCELLED', 5, 5);
  });

  it('does not create a new order when a cancelled one is repeated', async () => {
    const order = await createOrder();
    await cancelOrder(app, order.id, order.token).expect(200);

    const response = await postOrder(app, cart, order).expect(201);

    expect(response.body).toEqual({ ...order.body, status: 'CANCELLED' });
    expect(await prisma.order.count()).toBe(1);
    await expectState(order.id, 'CANCELLED', 5, 5);
  });

  describe('access', () => {
    it('requires a token whether or not the order exists', async () => {
      const order = await createOrder();

      for (const id of [order.id, randomUUID()]) {
        const response = await request(app.getHttpServer())
          .post(`/api/orders/${id}/cancel`)
          .expect(401);

        expect(response.body).toMatchObject({ code: 'ORDER_TOKEN_REQUIRED' });
      }
      await expectState(order.id, 'CONFIRMED', 3, 4);
    });

    it('gives the same answer for every kind of denied access', async () => {
      const order = await createOrder({
        items: [{ productId: MUG_ID, quantity: 1 }],
        expectedTotalCents: 1000,
      });
      const other = await createOrder({
        items: [{ productId: MUG_ID, quantity: 1 }],
        expectedTotalCents: 1000,
      });
      const attempts = [
        cancelOrder(app, order.id, other.token),
        cancelOrder(app, order.id, createCredentials().token),
        cancelOrder(app, order.id, 'malformed'),
        cancelOrder(app, randomUUID(), order.token),
        cancelOrder(app, 'not-a-uuid', order.token),
      ];

      for (const attempt of attempts) {
        const response = await attempt.expect(404);

        expect(response.body).toEqual({
          statusCode: 404,
          code: 'ORDER_NOT_FOUND',
          message: 'Order not found',
        });
      }
      await expectState(order.id, 'CONFIRMED', 3, 5);
      await expectState(other.id, 'CONFIRMED', 3, 5);
    });
  });

  it('rolls back the status and all stock when a later step fails', async () => {
    const order = await createOrder();
    const log = jest
      .spyOn(process.stderr, 'write')
      .mockImplementation(() => true);
    // The mug is updated first, then this makes the lamp update fail.
    await prisma.$executeRaw`
      ALTER TABLE products ADD CONSTRAINT forced_failure
      CHECK (name <> 'Lamp' OR stock < 5)`;

    try {
      await cancelOrder(app, order.id, order.token).expect(500);
    } finally {
      await prisma.$executeRaw`ALTER TABLE products DROP CONSTRAINT forced_failure`;
    }

    expect(log.mock.calls.join('')).toContain('forced_failure');
    await expectState(order.id, 'CONFIRMED', 3, 4);

    await cancelOrder(app, order.id, order.token).expect(200);
    await expectState(order.id, 'CANCELLED', 5, 5);
  });

  describe('concurrency', () => {
    const statuses = (responses: { status: number }[]) =>
      responses.map(({ status }) => status).sort((a, b) => a - b);

    it('returns stock once for parallel cancellations', async () => {
      const order = await createOrder();

      const responses = await Promise.all(
        Array.from({ length: 10 }, () =>
          cancelOrder(app, order.id, order.token),
        ),
      );

      expect(statuses(responses)).toEqual([
        200,
        ...Array.from({ length: 9 }, () => 409),
      ]);
      await expectState(order.id, 'CANCELLED', 5, 5);
    });

    it('keeps stock exact while orders are created and cancelled', async () => {
      // Saved items are read by name (lamp first), so without sorting a cancel
      // would lock products in the opposite order and deadlock.
      const oneOfEach: OrderRequest = {
        items: [
          { productId: MUG_ID, quantity: 1 },
          { productId: LAMP_ID, quantity: 1 },
        ],
        expectedTotalCents: 3500,
      };
      const existing = await Promise.all(
        Array.from({ length: 5 }, () => createOrder(oneOfEach)),
      );

      const [cancelled, created] = await Promise.all([
        Promise.all(
          existing.map(({ id, token }) => cancelOrder(app, id, token)),
        ),
        Promise.all(
          Array.from({ length: 15 }, () => postOrder(app, oneOfEach)),
        ),
      ]);

      expect(statuses(cancelled)).toEqual([200, 200, 200, 200, 200]);
      expect(
        created.every(({ status }) => status === 201 || status === 409),
      ).toBe(true);

      const sold = created.filter(({ status }) => status === 201).length;
      expect(sold).toBeLessThanOrEqual(5);
      const products = await prisma.product.findMany();
      expect(products.map(({ stock }) => stock)).toEqual([5 - sold, 5 - sold]);
      expect(await prisma.order.count({ where: { status: 'CONFIRMED' } })).toBe(
        sold,
      );
    });

    it('never sells again when create retries race with a cancel', async () => {
      const order = await createOrder();

      const [cancelled, ...retries] = await Promise.all([
        cancelOrder(app, order.id, order.token),
        ...Array.from({ length: 5 }, () => postOrder(app, cart, order)),
      ]);

      expect(cancelled.status).toBe(200);
      expect(retries.map(orderId)).toEqual(
        Array.from({ length: 5 }, () => order.id),
      );
      expect(await prisma.order.count()).toBe(1);
      await expectState(order.id, 'CANCELLED', 5, 5);
    });
  });
});
