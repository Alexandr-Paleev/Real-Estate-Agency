import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { InquiriesController } from './inquiries.controller';

@Module({
  controllers: [InquiriesController],
  providers: [PrismaService],
})
export class InquiriesModule {}
