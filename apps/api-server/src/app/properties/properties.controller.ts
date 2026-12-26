import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
  UsePipes,
  NotFoundException,
} from '@nestjs/common';
import { PropertiesService } from './properties.service';
import { AdminGuard } from '../common/auth/admin.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { propertySchema } from '@real-estate-agency/db';

@Controller('properties')
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Get()
  findAll(@Query('lang') lang: string) {
    return this.propertiesService.findAll(lang);
  }

  @Get(':slug')
  async findBySlug(@Param('slug') slug: string, @Query('lang') lang: string) {
    const property = await this.propertiesService.findBySlug(slug, lang);
    if (!property) throw new NotFoundException('Property not found');
    return property;
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  @UsePipes(new ZodValidationPipe(propertySchema.partial()))
  async update(
    @Param('id') id: string,
    @Body() body: { title?: string; price?: number },
    @Query('lang') lang = 'EN',
  ) {
    if (!(await this.propertiesService.exists(id))) {
      throw new NotFoundException('Property not found');
    }
    return this.propertiesService.update(id, body, lang);
  }
}
