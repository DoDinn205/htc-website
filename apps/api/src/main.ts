
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import cookieParser = require('cookie-parser');
import { AppModule } from './modules/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Số lớp proxy phía trước API (Next.js rewrite, nginx...) để request.ip là IP người dùng thật
  const proxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 1);
  (app.getHttpAdapter().getInstance() as { set: (key: string, value: number) => void }).set('trust proxy', proxyHops);

  app.use(cookieParser());

  app.setGlobalPrefix(process.env.API_PREFIX || 'api/v1');

  const corsOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableShutdownHooks();

  const port = Number(process.env.PORT || 4000);

  await app.listen(port, '0.0.0.0');

  console.log(
    `HTC API listening on http://localhost:${port}/api/v1`,
  );
}

bootstrap();
