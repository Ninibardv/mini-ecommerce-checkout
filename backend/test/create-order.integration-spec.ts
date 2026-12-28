import { INestApplication } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createCredentials, orderId, postOrder } from './order-requests';
import { clearDatabase, createTestApp, productData } from './test-app';

// Stock is reserved in ascending id order: the mug first, then the lamp.
const MUG_ID = '00000000-0000-4000-8000-00000000000a';
const LAMP_ID = '00000000-0000-4000-8000-00000000000b';

describe('POST /api/orders', () => {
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

  const expectNothingChanged = async () => {
    expect(await prisma.order.count()).toBe(0);
    expect(await prisma.orderItem.count()).toBe(0);
    expect(await stockOf(MUG_ID)).toBe(5);
    expect(await stockOf(LAMP_ID)).toBe(5);
  };

  describe('success', () => {
    it('creates an order with database prices and reduces stock', async () => {
      const response = await postOrder(app, {
        items: [
          { productId: MUG_ID, quantity: 2 },
          { productId: LAMP_ID, quantity: 1 },
        ],
        expectedTotalCents: 4500,
      }).expect(201);

      expect(response.body).toEqual({
        id: expect.any(String) as string,
        status: 'CONFIRMED',
        items: [
          {
            productId: LAMP_ID,
            productName: 'Lamp',
            unitPriceCents: 2500,
            quantity: 1,
            lineTotalCents: 2500,
          },
          {
            productId: MUG_ID,
            productName: 'Mug',
            unitPriceCents: 1000,
            quantity: 2,
            lineTotalCents: 2000,
          },
        ],
        subtotalCents: 4500,
        totalCents: 4500,
        createdAt: expect.any(String) as string,
      });
      expect(await stockOf(MUG_ID)).toBe(3);
      expect(await stockOf(LAMP_ID)).toBe(4);

      const saved = await prisma.order.findUniqueOrThrow({
        where: { id: orderId(response) },
        include: { items: true },
      });
      expect(saved).toMatchObject({ subtotalCents: 4500, totalCents: 4500 });
      expect(saved.items).toHaveLength(2);
    });

    it('stores only the hash of the token and returns neither', async () => {
      const credentials = createCredentials();
      const hash = createHash('sha256').update(credentials.token).digest('hex');

      const response = await postOrder(
        app,
        {
          items: [{ productId: MUG_ID, quantity: 1 }],
          expectedTotalCents: 1000,
        },
        credentials,
      ).expect(201);

      const saved = await prisma.order.findFirstOrThrow();
      expect(saved.accessTokenHash).toBe(hash);
      expect(JSON.stringify(saved)).not.toContain(credentials.token);
      expect(response.text).not.toContain(credentials.token);
      expect(response.text).not.toContain(hash);
    });
  });

  describe('validation', () => {
    const item = { productId: MUG_ID, quantity: 1 };

    it.each<[string, unknown]>([
      ['no body', undefined],
      ['an array body', [{ items: [item], expectedTotalCents: 1000 }]],
      ['an empty cart', { items: [], expectedTotalCents: 1000 }],
      ['items that are not a list', { items: item, expectedTotalCents: 1000 }],
      ...[null, 'mug', 1, true, {}, [], [item], [[item]]].map(
        (value): [string, unknown] => [
          `the item ${JSON.stringify(value)}`,
          { items: [value], expectedTotalCents: 1000 },
        ],
      ),
      [
        'a list after a valid item',
        { items: [item, [item]], expectedTotalCents: 1000 },
      ],
      [
        'an item without a quantity',
        { items: [{ productId: MUG_ID }], expectedTotalCents: 1000 },
      ],
      [
        'an item without a product',
        { items: [{ quantity: 1 }], expectedTotalCents: 1000 },
      ],
      [
        'too many items',
        {
          items: Array.from({ length: 21 }, () => ({
            productId: randomUUID(),
            quantity: 1,
          })),
          expectedTotalCents: 1000,
        },
      ],
      ...[0, -1, 1.5, 100, '2', null].map((quantity): [string, unknown] => [
        `quantity ${JSON.stringify(quantity)}`,
        { items: [{ ...item, quantity }], expectedTotalCents: 1000 },
      ]),
      [
        'an invalid product id',
        {
          items: [{ ...item, productId: 'mug' }],
          expectedTotalCents: 1000,
        },
      ],
      ['a repeated product', { items: [item, item], expectedTotalCents: 2000 }],
      [
        'a repeated product in another letter case',
        {
          items: [item, { ...item, productId: MUG_ID.toUpperCase() }],
          expectedTotalCents: 2000,
        },
      ],
      ['no expected total', { items: [item] }],
      [
        'a client unit price',
        {
          items: [{ ...item, unitPriceCents: 1 }],
          expectedTotalCents: 1,
        },
      ],
      [
        'a client total',
        {
          items: [item],
          expectedTotalCents: 1000,
          totalCents: 1,
        },
      ],
    ])('rejects %s', async (_name, body) => {
      const { key, token } = createCredentials();

      const response = await request(app.getHttpServer())
        .post('/api/orders')
        .set('Idempotency-Key', key)
        .set('X-Order-Token', token)
        .send(body as object | undefined)
        .expect(400);

      expect(response.body).toMatchObject({ code: 'VALIDATION_ERROR' });
      await expectNothingChanged();
    });

    const valid = createCredentials();

    it.each([
      ['Idempotency-Key', 'missing', undefined],
      ['Idempotency-Key', 'not a UUID', 'not-a-uuid'],
      ['X-Order-Token', 'missing', undefined],
      ['X-Order-Token', 'too short', valid.token.slice(1)],
      ['X-Order-Token', 'too long', `A${valid.token}`],
      ['X-Order-Token', 'not base64url', `+${valid.token.slice(1)}`],
      ['X-Order-Token', 'not 32 whole bytes', `${valid.token.slice(0, -1)}B`],
    ])('rejects %s when it is %s', async (header, _problem, value) => {
      const headers: Record<string, string> = {
        'Idempotency-Key': valid.key,
        'X-Order-Token': valid.token,
      };
      delete headers[header];
      if (value) headers[header] = value;

      const response = await request(app.getHttpServer())
        .post('/api/orders')
        .set(headers)
        .send({ items: [item], expectedTotalCents: 1000 })
        .expect(400);

      expect(response.body).toMatchObject({
        code: 'VALIDATION_ERROR',
        details: [{ field: header }],
      });
      if (value) expect(response.text).not.toContain(value);
      await expectNothingChanged();
    });
  });

  describe('rollback', () => {
    it('keeps all stock when a later product is short', async () => {
      const response = await postOrder(app, {
        items: [
          { productId: MUG_ID, quantity: 1 },
          { productId: LAMP_ID, quantity: 6 },
        ],
        expectedTotalCents: 16_000,
      }).expect(409);

      expect(response.body).toMatchObject({
        code: 'INSUFFICIENT_STOCK',
        details: [{ productId: LAMP_ID, requested: 6, available: 5 }],
      });
      await expectNothingChanged();
    });

    it('keeps all stock when a product does not exist', async () => {
      const unknownId = 'ffffffff-ffff-4fff-8fff-ffffffffffff';

      const response = await postOrder(app, {
        items: [
          { productId: MUG_ID, quantity: 1 },
          { productId: unknownId, quantity: 1 },
        ],
        expectedTotalCents: 2000,
      }).expect(404);

      expect(response.body).toMatchObject({
        code: 'PRODUCT_NOT_FOUND',
        details: [{ productId: unknownId }],
      });
      await expectNothingChanged();
    });

    it('keeps all stock when the client sends a manipulated total', async () => {
      const response = await postOrder(app, {
        items: [{ productId: MUG_ID, quantity: 2 }],
        expectedTotalCents: 1,
      }).expect(409);

      expect(response.body).toMatchObject({
        code: 'PRICE_CHANGED',
        details: [{ expectedTotalCents: 1, actualTotalCents: 2000 }],
      });
      await expectNothingChanged();
    });

    it('rejects a total that became outdated after a price change', async () => {
      await prisma.product.update({
        where: { id: MUG_ID },
        data: { priceCents: 1100 },
      });

      const response = await postOrder(app, {
        items: [{ productId: MUG_ID, quantity: 1 }],
        expectedTotalCents: 1000,
      }).expect(409);

      expect(response.body).toMatchObject({ code: 'PRICE_CHANGED' });
      await expectNothingChanged();
    });

    it('keeps all stock and leaks no secrets when saving fails', async () => {
      const output: string[] = [];
      for (const stream of [process.stdout, process.stderr]) {
        jest.spyOn(stream, 'write').mockImplementation((chunk) => {
          output.push(String(chunk));
          return true;
        });
      }
      const credentials = createCredentials();
      const hash = createHash('sha256').update(credentials.token).digest('hex');
      await prisma.$executeRaw`ALTER TABLE orders ADD CONSTRAINT forced_failure CHECK (false)`;

      try {
        const response = await postOrder(
          app,
          {
            items: [{ productId: MUG_ID, quantity: 1 }],
            expectedTotalCents: 1000,
          },
          credentials,
        ).expect(500);

        expect(response.body).toEqual({
          statusCode: 500,
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Internal Server Error',
        });
      } finally {
        await prisma.$executeRaw`ALTER TABLE orders DROP CONSTRAINT forced_failure`;
      }

      const logs = output.join('');
      expect(logs).toContain('forced_failure');
      expect(logs).not.toContain(credentials.token);
      expect(logs).not.toContain(hash);
      await expectNothingChanged();
    });
  });
});
