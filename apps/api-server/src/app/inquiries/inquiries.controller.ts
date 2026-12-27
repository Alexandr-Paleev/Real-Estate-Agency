import {
  Body,
  Controller,
  Get,
  Header,
  NotFoundException,
  Post,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { inquirySchema, type InquiryFormData } from '@real-estate-agency/db';
import { AdminGuard } from '../common/auth/admin.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PrismaService } from '../prisma.service';

// Inquiries hold visitors' contacts: anyone may send one, only the admin reads.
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
      propertyTitle: inquiry.property.translations[0]?.content ?? '',
    }));
  }

  @Post()
  @UsePipes(new ZodValidationPipe(inquirySchema))
  async create(@Body() body: InquiryFormData) {
    const property = await this.prisma.property.findUnique({
      where: { id: body.propertyId },
      select: { id: true },
    });
    if (!property) throw new NotFoundException('Property not found');

    await this.prisma.inquiry.create({ data: body });
    return { ok: true };
  }
}
