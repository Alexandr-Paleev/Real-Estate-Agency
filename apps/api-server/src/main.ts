/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { limitPosts } from './app/common/limit-posts';

const MINUTE = 60 * 1000;

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);

  app.enableCors({
    origin: [
      process.env.CLIENT_PORTAL_URL || 'http://localhost:4200',
      process.env.ADMIN_PANEL_URL || 'http://localhost:4300',
    ],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  });

  // After enableCors: without its headers a browser cannot read the refusal.
  // Behind a proxy set Express's "trust proxy" too, or all visitors count as
  // one address.
  app.use(`/${globalPrefix}/login`, limitPosts(10, 15 * MINUTE));
  app.use(`/${globalPrefix}/inquiries`, limitPosts(10, 60 * MINUTE));

  const port = process.env.PORT || 3000;
  await app.listen(port);
  Logger.log(
    `🚀 Application is running on: http://localhost:${port}/${globalPrefix}`,
  );
}

bootstrap();
