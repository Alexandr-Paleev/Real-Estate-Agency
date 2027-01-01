import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Post,
  ServiceUnavailableException,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { put } from '@vercel/blob';
import { z } from 'zod';
import { AdminGuard } from '../common/auth/admin.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PrismaService } from '../prisma.service';
import { deleteUnusedPhotos } from './delete-unused-photos';

const photosSchema = z.object({ urls: z.array(z.string()).max(100) });

@Controller('photos')
@UseGuards(AdminGuard)
export class PhotosController {
  constructor(private prisma: PrismaService) {}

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

  /** For a form that is closed: what it uploaded and no property took. */
  @Delete()
  @UsePipes(new ZodValidationPipe(photosSchema))
  async removeUnused(@Body() { urls }: z.infer<typeof photosSchema>) {
    await deleteUnusedPhotos(this.prisma, urls);
    return { ok: true };
  }
}
