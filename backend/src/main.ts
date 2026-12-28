import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { setupApp } from './app.setup';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  setupApp(app);
  // Lets running requests finish when a container is stopped.
  app.enableShutdownHooks();
  await app.listen(app.get(ConfigService).get<string>('PORT', '3000'));
}

void bootstrap();
