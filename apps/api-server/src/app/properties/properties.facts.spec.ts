import { BadRequestException } from '@nestjs/common';
import { editPropertySchema, newPropertySchema } from '@real-estate-agency/db';
import { describe, expect, it, vi } from 'vitest';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { PrismaService } from '../prisma.service';
import { PropertiesService } from './properties.service';

const property = {
  title: { EN: 'Villa' },
  description: { EN: 'Text.' },
  type: 'VILLA',
  price: 1,
  lat: 7.9,
  lng: 98.3,
};
const facts = {
  bedrooms: 4,
  bathrooms: 5,
  area: 420,
  landArea: 900,
  tenure: 'FREEHOLD',
};
const nothing = {
  bedrooms: null,
  bathrooms: null,
  area: null,
  landArea: null,
  tenure: null,
};

describe('the facts of a property', () => {
  it('are given to the edit form', async () => {
    const service = new PropertiesService({
      property: {
        findUnique: vi.fn().mockResolvedValue({
          ...property,
          ...facts,
          translations: [],
          images: [],
        }),
      },
    } as unknown as PrismaService);
    await expect(service.findForEdit('p1')).resolves.toMatchObject(facts);
  });

  it.each([
    ['new', newPropertySchema, { imageUrl: 'https://example.com/a.jpg' }],
    [
      'edited',
      editPropertySchema,
      { status: 'SOLD', images: ['/images/a.png'] },
    ],
  ])('are optional and checked in a %s one', (_, schema, rest) => {
    const parse = (change: object) =>
      new ZodValidationPipe(schema).transform(
        { ...property, ...rest, ...change },
        { type: 'body' },
      );

    for (const good of [{}, facts, nothing]) {
      expect(parse(good)).toEqual({ ...property, ...rest, ...good });
    }
    for (const bad of [
      { bedrooms: -1 },
      { bathrooms: 1.5 },
      { area: 0 },
      { landArea: '900' },
      { tenure: 'MINE' },
    ]) {
      expect(() => parse(bad)).toThrow(BadRequestException);
    }
  });
});
