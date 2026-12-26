import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { InquiriesModule } from './inquiries/inquiries.module';
import { PropertiesModule } from './properties/properties.module';

@Module({
  imports: [PropertiesModule, InquiriesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
