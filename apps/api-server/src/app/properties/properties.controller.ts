import {
  Controller,
  Delete,
  Get,
  Body,
  Patch,
  Post,
  Put,
  Param,
  Query,
  UseGuards,
  UsePipes,
  NotFoundException,
} from '@nestjs/common';
import { PropertiesService } from './properties.service';
import { AdminGuard } from '../common/auth/admin.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  editPropertySchema,
  newPropertySchema,
  propertySchema,
  type EditPropertyFormData,
  type NewPropertyFormData,
} from '../../../../../libs/shared/db/src';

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

  @Post()
  @UseGuards(AdminGuard)
  @UsePipes(new ZodValidationPipe(newPropertySchema))
  create(@Body() body: NewPropertyFormData) {
    return this.propertiesService.create(body);
  }

  @Get(':id/edit')
  @UseGuards(AdminGuard)
  async findForEdit(@Param('id') id: string) {
    const property = await this.propertiesService.findForEdit(id);
    if (!property) throw new NotFoundException('Property not found');
    return property;
  }

  @Put(':id')
  @UseGuards(AdminGuard)
  @UsePipes(new ZodValidationPipe(editPropertySchema))
  async replace(@Param('id') id: string, @Body() body: EditPropertyFormData) {
    if (!(await this.propertiesService.exists(id))) {
      throw new NotFoundException('Property not found');
    }
    return {
      ok: true,
      refreshed: await this.propertiesService.replace(id, body),
    };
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

  /** `inquiries`: how many inquiries the admin agreed to delete with it. */
  @Delete(':id')
  @UseGuards(AdminGuard)
  async remove(
    @Param('id') id: string,
    @Query('inquiries') inquiries?: string,
  ) {
    const agreed = Number(inquiries ?? 0);
    return {
      ok: true,
      refreshed: await this.propertiesService.remove(id, agreed),
    };
  }
}
