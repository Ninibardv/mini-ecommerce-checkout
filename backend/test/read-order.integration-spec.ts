import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  createCredentials,
  getOrder,
  orderId,
  postOrder,
} from './order-requests';
import { clearDatabase, createTestApp, productData } from './test-app';

describe('GET /api/orders/:id', () => {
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

  const createOrder = async () => {
    const credentials = createCredentials();
    const response = await postOrder(
      app,
      {
        items: [{ productId, quantity: 1 }],
        expectedTotalCents: productData.priceCents,
      },
      credentials,
    ).expect(201);

    return {
      id: orderId(response),
      token: credentials.token,
      body: response.body as unknown,
    };
  };

  it('returns the order as it was bought', async () => {
    const order = await createOrder();
    await prisma.product.update({
      where: { id: productId },
      data: { name: 'Renamed', priceCents: 1 },
    });

    const response = await getOrder(app, order.id, order.token).expect(200);

    expect(response.body).toEqual(order.body);
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('requires a token whether or not the order exists', async () => {
    const order = await createOrder();

    for (const id of [order.id, randomUUID()]) {
      const response = await request(app.getHttpServer())
        .get(`/api/orders/${id}`)
        .expect(401);

      expect(response.body).toMatchObject({ code: 'ORDER_TOKEN_REQUIRED' });
    }
  });

  it('gives the same answer for every kind of denied access', async () => {
    const [mine, other] = [await createOrder(), await createOrder()];
    const attempts = [
      getOrder(app, other.id, mine.token),
      getOrder(app, mine.id, createCredentials().token),
      getOrder(app, mine.id, 'malformed'),
      getOrder(app, mine.id, `${mine.token}A`),
      getOrder(app, randomUUID(), mine.token),
      getOrder(app, 'not-a-uuid', mine.token),
    ];

    for (const attempt of attempts) {
      const response = await attempt.expect(404);

      expect(response.body).toEqual({
        statusCode: 404,
        code: 'ORDER_NOT_FOUND',
        message: 'Order not found',
      });
    }
  });

  it('does not accept the token in the URL', async () => {
    const order = await createOrder();

    await request(app.getHttpServer())
      .get(`/api/orders/${order.id}?token=${order.token}`)
      .expect(401);
  });
});
