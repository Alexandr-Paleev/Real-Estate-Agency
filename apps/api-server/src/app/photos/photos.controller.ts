import {
  BadRequestException,
  Body,
  Controller,
  Post,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import { put } from '@vercel/blob';
import { AdminGuard } from '../common/auth/admin.guard';

@Controller('photos')
@UseGuards(AdminGuard)
export class PhotosController {
  /** Stores a JPEG, which is the whole body, and answers with its address. */
  @Post()
  async upload(@Body() photo: unknown) {
    // Every JPEG begins with these two bytes.
    if (!Buffer.isBuffer(photo) || photo.toString('hex', 0, 2) !== 'ffd8') {
      throw new BadRequestException('Not a JPEG');
    }
    // Vercel sets the first when the store is connected to the project.
    const { BLOB_STORE_ID, BLOB_READ_WRITE_TOKEN } = process.env;
    if (!BLOB_STORE_ID && !BLOB_READ_WRITE_TOKEN) {
      throw new ServiceUnavailableException(
        'No photo storage is connected. Paste an address instead.',
      );
    }
    const { url } = await put('property.jpg', photo, {
      access: 'public',
      addRandomSuffix: true,
      contentType: 'image/jpeg',
    });
    return { url };
  }
}
