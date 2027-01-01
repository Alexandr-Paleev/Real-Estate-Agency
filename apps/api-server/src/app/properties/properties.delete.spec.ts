import { ConflictException, NotFoundException } from '@nestjs/common';
import { del } from '@vercel/blob';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminGuard } from '../common/auth/admin.guard';
import type { PrismaService } from '../prisma.service';
import { PropertiesController } from './properties.controller';
import { PropertiesService } from './properties.service';

vi.mock('@vercel/blob', () => ({ del: vi.fn() }));

const STORE = 'https://store1.public.blob.vercel-storage.com';
const PHOTO = `${STORE}/property-a1.jpg`;
const PLAN = `${STORE}/property-b2.jpg`;

function setup({ found = true, inquiries = 0 } = {}) {
  const tx = {
    $queryRaw: vi
      .fn()
      .mockResolvedValue(found ? [{ slug: 'villa', plan: PLAN }] : []),
    property: { delete: vi.fn() },
    inquiry: { deleteMany: vi.fn().mockResolvedValue({ count: inquiries }) },
    translation: { deleteMany: vi.fn() },
    propertyImage: {
      findMany: vi
        .fn()
        .mockResolvedValue([{ url: PHOTO }, { url: '/images/a.png' }]),
      deleteMany: vi.fn(),
    },
  };
  // What is thrown inside comes out, as with Prisma's. That PostgreSQL then
  // undoes the writes, this fake cannot show.
  const prisma = {
    $transaction: (work: (client: typeof tx) => unknown) => work(tx),
    // No other property has them.
    property: { findMany: async () => [] },
    propertyImage: { findMany: async () => [] },
  };
  const service = new PropertiesService(prisma as unknown as PrismaService);
  return { controller: new PropertiesController(service), tx };
}

describe('deleting a property', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.mocked(del).mockClear();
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

  it('is for the admin only', () => {
    expect(
      Reflect.getMetadata('__guards__', PropertiesController.prototype.remove),
    ).toEqual([AdminGuard]);
  });

  it('deletes it with its texts and photos, and refreshes the site', async () => {
    const { controller, tx } = setup();
    await expect(controller.remove('p1')).resolves.toEqual({
      ok: true,
      refreshed: true,
    });
    expect(tx.translation.deleteMany).toHaveBeenCalledWith({
      where: { entityId: 'p1' },
    });
    expect(tx.propertyImage.deleteMany).toHaveBeenCalledWith({
      where: { propertyId: 'p1' },
    });
    expect(tx.property.delete).toHaveBeenCalledWith({ where: { id: 'p1' } });
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      expect.stringContaining('tag=properties'),
      expect.stringContaining('tag=property-villa'),
    ]);
    // The uploaded ones, not the site's own.
    expect(del).toHaveBeenCalledExactlyOnceWith(
      [PLAN, PHOTO],
      expect.anything(),
    );
  });

  it.each([undefined, '1', '3', 'x'])(
    'refuses it with 2 inquiries when the admin agreed to %s',
    async (agreed) => {
      const { controller, tx } = setup({ inquiries: 2 });
      const error = await controller.remove('p1', agreed).catch((e) => e);
      expect(error).toBeInstanceOf(ConflictException);
      expect(error.getResponse()).toEqual({ inquiries: 2 });
      expect(tx.property.delete).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(del).not.toHaveBeenCalled();
    },
  );

  it('deletes it with the inquiries the admin agreed to', async () => {
    const { controller, tx } = setup({ inquiries: 2 });
    await expect(controller.remove('p1', '2')).resolves.toEqual({
      ok: true,
      refreshed: true,
    });
    expect(tx.inquiry.deleteMany).toHaveBeenCalledWith({
      where: { propertyId: 'p1' },
    });
    expect(tx.property.delete).toHaveBeenCalled();
  });

  it('answers 404 for an unknown id and deletes nothing', async () => {
    const { controller, tx } = setup({ found: false });
    await expect(controller.remove('no')).rejects.toThrow(NotFoundException);
    expect(tx.inquiry.deleteMany).not.toHaveBeenCalled();
  });
});
