import { Body, Controller, Get, Logger, Post } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Type } from 'class-transformer';
import { IsInt, ValidateNested } from 'class-validator';
import request from 'supertest';
import { setupApp } from '../app.setup';

class ItemDto {
  @IsInt()
  quantity!: number;
}

class ExampleDto {
  @ValidateNested({ each: true })
  @Type(() => ItemDto)
  items!: ItemDto[];
}

@Controller('example')
class ExampleController {
  @Post()
  create(@Body() body: ExampleDto): ExampleDto {
    return body;
  }

  @Get('failure')
  fail(): never {
    throw new Error('connection to secret-host failed');
  }
}

describe('Error handling', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [ExampleController],
    }).compile();

    app = module.createNestApplication<NestExpressApplication>();
    setupApp(app);
    await app.init();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('reports the path of an invalid nested field', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/example')
      .send({ items: [{ quantity: 1 }, { quantity: 1.5 }] })
      .expect(400);

    expect(response.body).toEqual({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Request validation failed',
      details: [
        {
          field: 'items.1.quantity',
          messages: ['quantity must be an integer number'],
        },
      ],
    });
  });

  it('rejects unknown fields without repeating their values', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/example')
      .send({ items: [{ quantity: 1, unitPriceCents: 987654 }] })
      .expect(400);

    expect(response.body).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [{ field: 'items.0.unitPriceCents' }],
    });
    expect(response.text).not.toContain('987654');
  });

  it('does not repeat malformed JSON in the response', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/example')
      .set('Content-Type', 'application/json')
      .send('{"secret-value"')
      .expect(400);

    expect(response.body).toEqual({
      statusCode: 400,
      code: 'BAD_REQUEST',
      message: 'Bad Request',
    });
  });

  it('returns 413 for an oversized body', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/example')
      .send({ items: 'x'.repeat(200_000) })
      .expect(413);

    expect(response.body).toEqual({
      statusCode: 413,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Payload Too Large',
    });
  });

  it('does not repeat the URL of an unknown route', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/unknown?value=secret-value')
      .expect(404);

    expect(response.body).toEqual({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'Not Found',
    });
  });

  it('logs unexpected errors and hides their details', async () => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();

    const response = await request(app.getHttpServer())
      .get('/api/example/failure')
      .expect(500);

    expect(response.body).toEqual({
      statusCode: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Internal Server Error',
    });
    expect(log).toHaveBeenCalledWith(expect.stringContaining('secret-host'));
  });
});
