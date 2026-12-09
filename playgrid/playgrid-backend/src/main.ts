import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfiguredIoAdapter } from './common/configured-io.adapter';
import { assertProductionEnvironment } from './common/production-config';
import { getUploadsDirectory } from './modules/uploads/uploads.config';
import { AppModule } from './app.module';

async function bootstrap() {
  assertProductionEnvironment();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);
  const allowedOrigins = (configService.get<string>('CORS_ORIGINS') ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (!allowedOrigins.length && process.env.NODE_ENV === 'production') {
    throw new Error('CORS_ORIGINS deve conter o domínio do frontend em produção');
  }
  const corsOrigin = allowedOrigins.length ? allowedOrigins : '*';

  app.enableCors({ origin: corsOrigin });
  app.useWebSocketAdapter(new ConfiguredIoAdapter(app, corsOrigin));
  app.useStaticAssets(getUploadsDirectory(configService), {
    prefix: '/uploads/',
  });

  await app.listen(Number(configService.get<string>('PORT') ?? 3000));
}
bootstrap();
