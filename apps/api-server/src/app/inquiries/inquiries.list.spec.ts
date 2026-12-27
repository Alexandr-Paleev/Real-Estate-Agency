import { describe, expect, it, vi } from 'vitest';
import { AdminGuard } from '../common/auth/admin.guard';
import type { PrismaService } from '../prisma.service';
import { InquiriesController } from './inquiries.controller';

const guardsOf = (method: 'create' | 'findAll') =>
  Reflect.getMetadata('__guards__', InquiriesController.prototype[method]);

describe('GET /inquiries', () => {
  it('is for the admin only, sending an inquiry stays open to all', () => {
    expect(guardsOf('findAll')).toEqual([AdminGuard]);
    expect(guardsOf('create')).toBeUndefined();
  });

  it('gives the newest first, each with the title of its property', async () => {
    const createdAt = new Date('2026-05-01T10:00:00Z');
    const row = {
      id: 'i1',
      name: 'Anna',
      contact: '+66 1',
      message: '',
      createdAt,
    };
    const findMany = vi.fn().mockResolvedValue([
      { ...row, property: { translations: [{ content: 'Villa' }] } },
      { ...row, id: 'i2', property: { translations: [] } },
    ]);
    const controller = new InquiriesController({
      inquiry: { findMany },
    } as unknown as PrismaService);

    await expect(controller.findAll()).resolves.toEqual([
      { ...row, propertyTitle: 'Villa' },
      { ...row, id: 'i2', propertyTitle: '' },
    ]);
    expect(findMany.mock.calls[0][0]).toMatchObject({
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  });
});
