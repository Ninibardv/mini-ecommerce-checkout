import { INestApplication } from '@nestjs/common';
import { randomBytes, randomUUID } from 'node:crypto';
import { Server } from 'node:http';
import request, { Test } from 'supertest';

export interface OrderRequest {
  items: { productId: string; quantity: number }[];
  expectedTotalCents: number;
}

export interface Credentials {
  key: string;
  token: string;
}

export function createCredentials(): Credentials {
  return { key: randomUUID(), token: randomBytes(32).toString('base64url') };
}

export function postOrder(
  app: INestApplication<Server>,
  body: OrderRequest,
  { key, token }: Credentials = createCredentials(),
): Test {
  return request(app.getHttpServer())
    .post('/api/orders')
    .set('Idempotency-Key', key)
    .set('X-Order-Token', token)
    .send(body);
}

export function getOrder(
  app: INestApplication<Server>,
  id: string,
  token: string,
): Test {
  return request(app.getHttpServer())
    .get(`/api/orders/${id}`)
    .set('X-Order-Token', token);
}

export function cancelOrder(
  app: INestApplication<Server>,
  id: string,
  token: string,
): Test {
  return request(app.getHttpServer())
    .post(`/api/orders/${id}/cancel`)
    .set('X-Order-Token', token);
}

export function orderId(response: { body: unknown }): string {
  return (response.body as { id: string }).id;
}
