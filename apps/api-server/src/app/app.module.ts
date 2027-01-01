import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { InquiriesModule } from './inquiries/inquiries.module';
import { PhotosController } from './photos/photos.controller';
import { PrismaService } from './prisma.service';
import { PropertiesModule } from './properties/properties.module';

@Module({
  imports: [PropertiesModule, InquiriesModule],
  controllers: [AppController, PhotosController],
  providers: [PrismaService],
})
export class AppModule {}
