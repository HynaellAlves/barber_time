import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

try {
  process.loadEnvFile('.env');
} catch {
  // .env é opcional (ex: variáveis já definidas pelo ambiente de deploy)
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: process.env.WEB_URL });
  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
