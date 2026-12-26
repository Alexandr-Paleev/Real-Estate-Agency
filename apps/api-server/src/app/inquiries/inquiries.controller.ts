import {
  Body,
  Controller,
  NotFoundException,
  Post,
  UsePipes,
} from '@nestjs/common';
import { inquirySchema, type InquiryFormData } from '@real-estate-agency/db';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PrismaService } from '../prisma.service';

// No route reads inquiries yet: they hold visitors' contacts.
@Controller('inquiries')
export class InquiriesController {
  constructor(private readonly prisma: PrismaService) {}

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
