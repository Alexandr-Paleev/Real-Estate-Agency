import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma.service';
import { PropertiesService } from './properties.service';

describe('the list of properties', () => {
  // The order itself is Postgres's work: this holds only that it is asked for.
  it('is asked for oldest first, with the id for equal times', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const prisma = { property: { findMany } } as unknown as PrismaService;

    await new PropertiesService(prisma).findAll();

    expect(findMany.mock.calls[0][0].orderBy).toEqual([
      { createdAt: 'asc' },
      { id: 'asc' },
    ]);
  });
});
