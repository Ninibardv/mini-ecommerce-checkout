import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Server } from 'node:http';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Application', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = module.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('connects to the PostgreSQL test database', async () => {
    const rows = await app.get(PrismaService).$queryRaw<
      { database: string }[]
    >`SELECT current_database()::text AS database`;

    expect(rows[0]?.database).toMatch(/_test$/);
  });

  it('returns 404 for an unknown route', async () => {
    await request(app.getHttpServer()).get('/api/unknown').expect(404);
  });
});
