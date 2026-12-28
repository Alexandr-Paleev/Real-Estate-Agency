import { Prisma } from '@prisma/client';
import { expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma.service';
import { PropertiesService } from './properties.service';

it('gives the price as a number: the site compares prices', async () => {
  const service = new PropertiesService({
    property: {
      findMany: vi.fn().mockResolvedValue([
        {
          price: new Prisma.Decimal('45000000'),
          translations: [],
          images: [],
        },
      ]),
    },
  } as unknown as PrismaService);
  expect((await service.findAll())[0].price).toBe(45000000);
});
