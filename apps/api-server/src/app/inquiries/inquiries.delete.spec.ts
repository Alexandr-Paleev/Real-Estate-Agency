import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AdminGuard } from '../common/auth/admin.guard';
import type { PrismaService } from '../prisma.service';
import { InquiriesController } from './inquiries.controller';

function setup(found: number) {
  const deleteMany = vi.fn().mockResolvedValue({ count: found });
  const controller = new InquiriesController({
    inquiry: { deleteMany },
  } as unknown as PrismaService);
  return { controller, deleteMany };
}

describe('deleting an inquiry', () => {
  it('is for the admin only', () => {
    expect(
      Reflect.getMetadata('__guards__', InquiriesController.prototype.remove),
    ).toEqual([AdminGuard]);
  });

  it('deletes that one', async () => {
    const { controller, deleteMany } = setup(1);
    await expect(controller.remove('i1')).resolves.toEqual({ ok: true });
    expect(deleteMany).toHaveBeenCalledWith({ where: { id: 'i1' } });
  });

  it('answers 404 for an unknown id', async () => {
    const { controller } = setup(0);
    await expect(controller.remove('no')).rejects.toThrow(NotFoundException);
  });
});
