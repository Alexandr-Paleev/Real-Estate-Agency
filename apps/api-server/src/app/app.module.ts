import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { InquiriesModule } from './inquiries/inquiries.module';
import { PhotosController } from './photos/photos.controller';
import { PropertiesModule } from './properties/properties.module';

@Module({
  imports: [PropertiesModule, InquiriesModule],
  controllers: [AppController, PhotosController],
  providers: [AppService],
})
export class AppModule {}
