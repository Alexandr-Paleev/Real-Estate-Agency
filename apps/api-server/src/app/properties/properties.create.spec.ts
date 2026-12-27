import { BadRequestException } from '@nestjs/common';
import { newPropertySchema } from '@real-estate-agency/db';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminGuard } from '../common/auth/admin.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { PrismaService } from '../prisma.service';
import { PropertiesController } from './properties.controller';
import { PropertiesService } from './properties.service';

const input = {
  title: { EN: 'Sea View Villa', RU: 'Вилла с видом на море', TH: '' },
  description: { EN: 'Near the beach.', RU: '', TH: '' },
  type: 'VILLA' as const,
  price: 100,
  lat: 7.98,
  lng: 98.29,
  imageUrl: 'https://example.com/villa.jpg',
};

/** A service over a database where these slugs are taken. */
function setup(...taken: string[]) {
  const create = vi.fn(async ({ data }) => ({
    ...data,
    id: 'new',
    translations: data.translations.create,
    images: [data.images.create],
  }));
  const prisma = {
    property: {
      create,
      findUnique: vi.fn(async ({ where }) =>
        taken.includes(where.slug) ? { id: 'old' } : null,
      ),
    },
  };
  const service = new PropertiesService(prisma as unknown as PrismaService);
  return { service, create };
}

describe('PropertiesService.create', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv('REVALIDATE_SECRET', 'test');
    vi.stubGlobal('fetch', fetchMock.mockReset().mockResolvedValue({}));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('stores an available property and gives it back', async () => {
    const { service, create } = setup();
    await expect(service.create(input)).resolves.toMatchObject({
      id: 'new',
      slug: 'sea-view-villa',
      title: 'Sea View Villa',
      images: ['https://example.com/villa.jpg'],
    });
    expect(create.mock.calls[0][0].data.status).toBe('AVAILABLE');
  });

  it('stores no empty translation: the site shows English instead', async () => {
    const { service, create } = setup();
    await service.create(input);
    expect(
      create.mock.calls[0][0].data.translations.create.map(
        (t: { lang: string; field: string }) => `${t.lang} ${t.field}`,
      ),
    ).toEqual(['EN title', 'RU title', 'EN description']);
  });

  it('gives a second property with the same title its own address', async () => {
    const { service } = setup('sea-view-villa');
    const { slug } = await service.create(input);
    expect(slug).toMatch(/^sea-view-villa-[0-9a-f]{6}$/);
  });

  it('makes an address for a title without Latin letters', async () => {
    const { service } = setup();
    const title = { ...input.title, EN: 'Вилла' };
    expect((await service.create({ ...input, title })).slug).toBe('property');
  });

  it('revalidates the list and the new page on the portal', async () => {
    await setup().service.create(input);
    const tags = fetchMock.mock.calls.map(([url]) =>
      new URL(url).searchParams.get('tag'),
    );
    expect(tags).toEqual(['properties', 'property-sea-view-villa']);
  });
});

describe('POST /properties', () => {
  const parse = (change: object) =>
    new ZodValidationPipe(newPropertySchema).transform(
      { ...input, ...change },
      { type: 'body' },
    );

  it('is for the admin only', () => {
    expect(
      Reflect.getMetadata('__guards__', PropertiesController.prototype.create),
    ).toEqual([AdminGuard]);
  });

  it('takes a full property', () => {
    expect(parse({})).toEqual(input);
  });

  it.each([
    { title: { EN: '  ', RU: 'Вилла' } },
    { description: { EN: '' } },
    { type: 'CASTLE' },
    { price: 0 },
    { lat: 98.29, lng: 7.98 },
    { imageUrl: 'http://example.com/villa.jpg' },
    { imageUrl: 'javascript:alert(1)' },
  ])('refuses %o', (change) => {
    expect(() => parse(change)).toThrow(BadRequestException);
  });
});
