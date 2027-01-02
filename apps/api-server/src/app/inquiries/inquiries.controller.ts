import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import {
  inquiryMarkSchema,
  inquirySchema,
  type InquiryFormData,
  type InquiryMark,
} from '../../../../../libs/shared/db/src';
import { AdminGuard } from '../common/auth/admin.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PrismaService } from '../prisma.service';
import { notifyOfInquiry } from './notify-of-inquiry';

// Inquiries hold visitors' contacts: anyone may send one, only the admin reads,
// marks and deletes them.
@Controller('inquiries')
export class InquiriesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @UseGuards(AdminGuard)
  @Header('Cache-Control', 'no-store')
  async findAll() {
    const inquiries = await this.prisma.inquiry.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        property: {
          select: {
            translations: { where: { lang: 'EN', field: 'title' } },
          },
        },
      },
    });
    return inquiries.map((inquiry) => ({
      id: inquiry.id,
      name: inquiry.name,
      contact: inquiry.contact,
      message: inquiry.message,
      createdAt: inquiry.createdAt,
      handled: inquiry.handled,
      propertyTitle: inquiry.property.translations[0]?.content ?? '',
    }));
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  @UsePipes(new ZodValidationPipe(inquiryMarkSchema))
  async mark(@Param('id') id: string, @Body() { handled }: InquiryMark) {
    // updateMany: an unknown id is a count of 0, not an exception.
    const { count } = await this.prisma.inquiry.updateMany({
      where: { id },
      data: { handled },
    });
    if (!count) throw new NotFoundException('Inquiry not found');
    return { ok: true };
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  async remove(@Param('id') id: string) {
    const { count } = await this.prisma.inquiry.deleteMany({ where: { id } });
    if (!count) throw new NotFoundException('Inquiry not found');
    return { ok: true };
  }

  @Post()
  @UsePipes(new ZodValidationPipe(inquirySchema))
  async create(@Body() body: InquiryFormData) {
    const property = await this.prisma.property.findUnique({
      where: { id: body.propertyId, deletedAt: null },
      select: { id: true },
    });
    if (!property) throw new NotFoundException('Property not found');

    await this.prisma.inquiry.create({ data: body });
    await notifyOfInquiry(this.prisma, body.propertyId);
    return { ok: true };
  }
}
