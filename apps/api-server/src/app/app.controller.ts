import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { z } from 'zod';
import { AppService } from './app.service';
import { logIn } from './common/auth/admin-auth';
import { ZodValidationPipe } from './common/pipes/zod-validation.pipe';

const loginSchema = z.object({ password: z.string() });

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getData() {
    return this.appService.getData();
  }

  @Post('login')
  @HttpCode(200)
  logIn(@Body(new ZodValidationPipe(loginSchema)) body: { password: string }) {
    return { token: logIn(body.password) };
  }
}
