import { HttpStatus, Injectable } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { ApiException } from '../common/api.exception';
import { OrderStatus, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { hashAccessToken, hashesMatch, isAccessToken } from './access-token';
import { CreateOrderDto, OrderItemDto } from './dto/create-order.dto';
import {
  OrderResponse,
  OrderWithItems,
  toOrderResponse,
} from './order-response';
import { calculateSubtotalCents, PricedItem } from './order-totals';

interface ReservedItem extends PricedItem {
  productId: string;
  productName: string;
}

const withItems = {
  items: { orderBy: { productName: 'asc' } },
} satisfies Prisma.OrderInclude;

const transactionOptions = {
  // Each statement must see what other requests committed while this one waited
  // for a lock.
  isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
  maxWait: 5_000,
  timeout: 10_000,
};

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    request: CreateOrderDto,
    idempotencyKey: string,
    accessToken: string,
  ): Promise<OrderResponse> {
    const accessTokenHash = hashAccessToken(accessToken);

    const order = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${idempotencyKey}, 0))`;

      const existing = await tx.order.findUnique({
        where: { idempotencyKey },
        include: withItems,
      });
      if (existing) {
        assertSameRequest(existing, request, accessTokenHash);
        return existing;
      }

      const items = await reserveStock(tx, request.items);
      const subtotalCents = calculateSubtotalCents(items);
      assertExpectedTotal(request.expectedTotalCents, subtotalCents);

      return tx.order.create({
        data: {
          idempotencyKey,
          accessTokenHash,
          subtotalCents,
          totalCents: subtotalCents,
          items: { create: items },
        },
        include: withItems,
      });
    }, transactionOptions);

    return toOrderResponse(order);
  }

  async findOne(
    id: string,
    accessToken: string | undefined,
  ): Promise<OrderResponse> {
    return toOrderResponse(await this.findAuthorized(id, accessToken));
  }

  async cancel(
    id: string,
    accessToken: string | undefined,
  ): Promise<OrderResponse> {
    const order = await this.findAuthorized(id, accessToken);

    await this.prisma.$transaction(async (tx) => {
      // Only one request can change the status, so stock is returned only once.
      const { count } = await tx.order.updateMany({
        where: { id, status: OrderStatus.CONFIRMED },
        data: { status: OrderStatus.CANCELLED },
      });
      if (count === 0) {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'ORDER_NOT_CANCELLABLE',
          'The order is already cancelled',
        );
      }

      for (const item of sortByProductId(order.items)) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }, transactionOptions);

    return toOrderResponse({ ...order, status: OrderStatus.CANCELLED });
  }

  private async findAuthorized(
    id: string,
    accessToken: string | undefined,
  ): Promise<OrderWithItems> {
    if (!accessToken) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'ORDER_TOKEN_REQUIRED',
        'The X-Order-Token header is required',
      );
    }

    if (!isUUID(id) || !isAccessToken(accessToken)) {
      throw orderNotFound();
    }

    const order = await this.prisma.order.findUnique({
      where: { id },
      include: withItems,
    });
    if (
      !order ||
      !hashesMatch(order.accessTokenHash, hashAccessToken(accessToken))
    ) {
      throw orderNotFound();
    }

    return order;
  }
}

// Every transaction locks products in the same order, which avoids deadlocks.
function sortByProductId<T extends { productId: string }>(items: T[]): T[] {
  return items.toSorted((a, b) => (a.productId < b.productId ? -1 : 1));
}

async function reserveStock(
  tx: Prisma.TransactionClient,
  items: OrderItemDto[],
): Promise<ReservedItem[]> {
  const reserved: ReservedItem[] = [];
  const failed: OrderItemDto[] = [];

  for (const item of sortByProductId(items)) {
    const [product] = await tx.product.updateManyAndReturn({
      where: { id: item.productId, stock: { gte: item.quantity } },
      data: { stock: { decrement: item.quantity } },
      select: { name: true, priceCents: true },
    });

    if (product) {
      reserved.push({
        productId: item.productId,
        productName: product.name,
        unitPriceCents: product.priceCents,
        quantity: item.quantity,
      });
    } else {
      failed.push(item);
    }
  }

  if (failed.length > 0) {
    throw await createReservationError(tx, failed);
  }
  return reserved;
}

async function createReservationError(
  tx: Prisma.TransactionClient,
  failed: OrderItemDto[],
): Promise<ApiException> {
  const products = await tx.product.findMany({
    where: { id: { in: failed.map((item) => item.productId) } },
    select: { id: true, stock: true },
  });
  const stockById = new Map(products.map(({ id, stock }) => [id, stock]));
  const missing = failed.filter((item) => !stockById.has(item.productId));

  if (missing.length > 0) {
    return new ApiException(
      HttpStatus.NOT_FOUND,
      'PRODUCT_NOT_FOUND',
      'Some products do not exist',
      missing.map(({ productId }) => ({ productId })),
    );
  }

  return new ApiException(
    HttpStatus.CONFLICT,
    'INSUFFICIENT_STOCK',
    'Some products do not have enough stock',
    failed.map(({ productId, quantity }) => ({
      productId,
      requested: quantity,
      available: stockById.get(productId),
    })),
  );
}

function assertExpectedTotal(expected: number, actual: number): void {
  if (expected !== actual) {
    throw new ApiException(
      HttpStatus.CONFLICT,
      'PRICE_CHANGED',
      'The order total has changed',
      [{ expectedTotalCents: expected, actualTotalCents: actual }],
    );
  }
}

function assertSameRequest(
  order: OrderWithItems,
  request: CreateOrderDto,
  accessTokenHash: string,
): void {
  const quantities = new Map(
    order.items.map((item) => [item.productId, item.quantity]),
  );
  const isSameRequest =
    hashesMatch(order.accessTokenHash, accessTokenHash) &&
    order.totalCents === request.expectedTotalCents &&
    order.items.length === request.items.length &&
    request.items.every(
      (item) => quantities.get(item.productId) === item.quantity,
    );

  if (!isSameRequest) {
    throw new ApiException(
      HttpStatus.CONFLICT,
      'IDEMPOTENCY_KEY_REUSED',
      'The Idempotency-Key was already used for a different request',
    );
  }
}

function orderNotFound(): ApiException {
  return new ApiException(
    HttpStatus.NOT_FOUND,
    'ORDER_NOT_FOUND',
    'Order not found',
  );
}
