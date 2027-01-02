import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AdminGuard } from '../common/auth/admin.guard';
import { PropertiesService } from './properties.service';

// Not under /properties: "trash" can be the slug of a property.
@Controller('trash')
@UseGuards(AdminGuard)
export class TrashController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Get()
  findAll() {
    return this.propertiesService.findTrash();
  }

  @Post(':id/restore')
  async restore(@Param('id') id: string) {
    return { ok: true, refreshed: await this.propertiesService.restore(id) };
  }
}
