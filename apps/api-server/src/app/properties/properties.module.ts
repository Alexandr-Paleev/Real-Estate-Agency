import { Module } from '@nestjs/common';
import { PropertiesService } from './properties.service';
import { PropertiesController } from './properties.controller';
import { TrashController } from './trash.controller';
import { PrismaService } from '../prisma.service';

@Module({
  controllers: [PropertiesController, TrashController],
  providers: [PropertiesService, PrismaService],
})
export class PropertiesModule {}
