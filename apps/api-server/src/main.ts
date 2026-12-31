import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app/app.module';
import { limitPosts } from './app/common/limit-posts';

const MINUTE = 60 * 1000;

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.disable('x-powered-by');
  // Vercel's proxy writes the visitor's address into X-Forwarded-For itself.
  // Elsewhere the header may be the visitor's own invention.
  if (process.env.VERCEL) app.set('trust proxy', 1);
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  // A photo is a body of its own. Vercel lets no more than 4.5 MB through.
  app.useBodyParser('raw', { type: 'image/jpeg', limit: '4mb' });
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
  // Behind another proxy than Vercel's set "trust proxy" above too, or all
  // visitors count as one address.
  app.use(`/${globalPrefix}/login`, limitPosts(10, 15 * MINUTE));
  app.use(`/${globalPrefix}/inquiries`, limitPosts(10, 60 * MINUTE));

  const port = process.env.PORT || 3000;
  await app.listen(port);
  Logger.log(
    `🚀 Application is running on: http://localhost:${port}/${globalPrefix}/properties`,
  );
}

bootstrap();
