import { BadRequestException, NotFoundException } from '@nestjs/common';
import { editPropertySchema } from '@real-estate-agency/db';
import { del } from '@vercel/blob';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminGuard } from '../common/auth/admin.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { PrismaService } from '../prisma.service';
import { PropertiesController } from './properties.controller';
import { PropertiesService } from './properties.service';

vi.mock('@vercel/blob', () => ({ del: vi.fn() }));

const input = {
  title: { EN: 'New title', RU: 'Новое название', TH: '' },
  description: { EN: 'New text.', RU: '', TH: '' },
  type: 'CONDO' as const,
  status: 'SOLD' as const,
  price: 5,
  lat: 7.9,
  lng: 98.3,
  images: ['/images/villa_rawai.png', 'https://example.com/2.jpg'],
};

const stored = {
  id: 'p1',
  slug: 'villa-rawai',
  type: 'VILLA',
  status: 'AVAILABLE',
  price: '65000000', // Prisma's Decimal turns into a string like this one
  lat: 7.78,
  lng: 98.32,
  agentId: 'a1',
  translations: [
    { lang: 'EN', field: 'title', content: 'Villa' },
    { lang: 'EN', field: 'description', content: 'Text.' },
    { lang: 'RU', field: 'title', content: 'Вилла' },
  ],
  images: [{ url: '/images/a.png' }, { url: '/images/b.png' }],
};

function setup(property: typeof stored | null) {
  const update = vi.fn().mockResolvedValue({ slug: 'villa-rawai' });
  const prisma = {
    property: {
      update,
      findUnique: vi.fn().mockResolvedValue(property),
      count: vi.fn().mockResolvedValue(property ? 1 : 0),
    },
  };
  const service = new PropertiesService(prisma as unknown as PrismaService);
  return { controller: new PropertiesController(service), update };
}

describe('editing a whole property', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv('REVALIDATE_SECRET', 'test');
    vi.stubGlobal(
      'fetch',
      fetchMock.mockReset().mockResolvedValue({ ok: true }),
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each(['findForEdit', 'replace'] as const)(
    '%s is for the admin only',
    (method) => {
      expect(
        Reflect.getMetadata(
          '__guards__',
          PropertiesController.prototype[method],
        ),
      ).toEqual([AdminGuard]);
    },
  );

  it('gives the form what is stored, with no English in place of a gap', async () => {
    const { controller } = setup(stored);
    await expect(controller.findForEdit('p1')).resolves.toEqual({
      title: { EN: 'Villa', RU: 'Вилла', TH: '' },
      description: { EN: 'Text.', RU: '', TH: '' },
      type: 'VILLA',
      status: 'AVAILABLE',
      price: 65000000,
      lat: 7.78,
      lng: 98.32,
      images: ['/images/a.png', '/images/b.png'],
    });
  });

  it('replaces the fields, texts and photos in one write', async () => {
    const { controller, update } = setup(stored);
    await expect(controller.replace('p1', input)).resolves.toEqual({
      ok: true,
      refreshed: true,
    });

    expect(update).toHaveBeenCalledTimes(1);
    const { where, data } = update.mock.calls[0][0];
    expect(where).toEqual({ id: 'p1' });
    expect(data).toMatchObject({
      type: 'CONDO',
      status: 'SOLD',
      price: 5,
      lat: 7.9,
      lng: 98.3,
      images: {
        deleteMany: {},
        create: [
          { url: '/images/villa_rawai.png', position: 0 },
          { url: 'https://example.com/2.jpg', position: 1 },
        ],
      },
    });
    // An emptied text is not stored: the site falls back to English.
    expect(
      data.translations.create.map(
        (t: { lang: string; field: string }) => `${t.lang} ${t.field}`,
      ),
    ).toEqual(['EN title', 'RU title', 'EN description']);
    // Links to the page keep working.
    expect(data).not.toHaveProperty('slug');
  });

  it('deletes the uploaded photos that were taken out', async () => {
    const photo = (name: string) =>
      `https://store1.public.blob.vercel-storage.com/property-${name}.jpg`;
    const prisma = {
      property: {
        count: async () => 1,
        findUnique: async () => ({
          plan: photo('plan'),
          images: [{ url: photo('kept') }, { url: photo('out') }],
        }),
        update: async () => ({ slug: 'villa-rawai' }),
        findMany: async () => [],
      },
      propertyImage: { findMany: async () => [{ url: photo('kept') }] },
    };
    await new PropertiesController(
      new PropertiesService(prisma as unknown as PrismaService),
    ).replace('p1', { ...input, images: [photo('kept')] });
    expect(del).toHaveBeenCalledExactlyOnceWith(
      [photo('plan'), photo('out')],
      expect.anything(),
    );
  });

  it('refreshes the list and the page on the portal', async () => {
    await setup(stored).controller.replace('p1', input);
    expect(
      fetchMock.mock.calls.map(([url]) => new URL(url).searchParams.get('tag')),
    ).toEqual(['properties', 'property-villa-rawai']);
  });

  it('answers 404 for an unknown id and writes nothing', async () => {
    const { controller, update } = setup(null);
    await expect(controller.findForEdit('no')).rejects.toThrow(
      NotFoundException,
    );
    await expect(controller.replace('no', input)).rejects.toThrow(
      NotFoundException,
    );
    expect(update).not.toHaveBeenCalled();
  });

  it('reads the photos in the order they were entered', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const findUnique = vi.fn().mockResolvedValue(null);
    const service = new PropertiesService({
      property: { findMany, findUnique },
    } as unknown as PrismaService);

    await service.findAll();
    await service.findBySlug('villa-rawai');
    await service.findForEdit('p1');

    const reads = [...findMany.mock.calls, ...findUnique.mock.calls];
    expect(reads.map(([query]) => query.include.images)).toEqual(
      Array(3).fill({ orderBy: { position: 'asc' } }),
    );
  });

  const parse = (change: object) =>
    new ZodValidationPipe(editPropertySchema).transform(
      { ...input, ...change },
      { type: 'body' },
    );

  it('takes a full property and drops a field it does not know', () => {
    expect(parse({ slug: 'mine', agentId: 'x' })).toEqual(input);
  });

  it.each([
    { title: { EN: ' ', RU: 'Вилла' } },
    { description: undefined },
    { type: 'CASTLE' },
    { status: 'GONE' },
    { price: 0 },
    { lat: 98.29, lng: 7.98 },
    { images: [] },
    { images: ['/images/a.png', 'http://example.com/a.jpg'] },
    { images: ['javascript:alert(1)'] },
    { images: ['//example.com/a.jpg'] },
    { images: ['/images/../api/hello'] },
  ])('refuses %o', (change) => {
    expect(() => parse(change)).toThrow(BadRequestException);
  });
});
