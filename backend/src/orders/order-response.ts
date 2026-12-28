import { Order, OrderItem, OrderStatus } from '../generated/prisma/client';
import { calculateLineTotalCents } from './order-totals';

export type OrderWithItems = Order & { items: OrderItem[] };

export interface OrderResponse {
  id: string;
  status: OrderStatus;
  items: {
    productId: string;
    productName: string;
    unitPriceCents: number;
    quantity: number;
    lineTotalCents: number;
  }[];
  subtotalCents: number;
  totalCents: number;
  createdAt: Date;
}

export function toOrderResponse(order: OrderWithItems): OrderResponse {
  return {
    id: order.id,
    status: order.status,
    items: order.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity,
      lineTotalCents: calculateLineTotalCents(item),
    })),
    subtotalCents: order.subtotalCents,
    totalCents: order.totalCents,
    createdAt: order.createdAt,
  };
}
