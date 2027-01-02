import { NotFoundException } from '@nestjs/common';
import { del } from '@vercel/blob';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminGuard } from '../common/auth/admin.guard';
import type { PrismaService } from '../prisma.service';
import { PropertiesController } from './properties.controller';
import { PropertiesService } from './properties.service';
import { TrashController } from './trash.controller';

vi.mock('@vercel/blob', () => ({ del: vi.fn() }));

const NOW = new Date('2027-01-31T12:00:00Z');
const MONTH_AGO = new Date('2027-01-01T12:00:00Z');

const STORE = 'https://store1.public.blob.vercel-storage.com';
const PHOTO = `${STORE}/property-a1.jpg`;
const PLAN = `${STORE}/property-b2.jpg`;
const SHARED = `${STORE}/property-c3.jpg`;

// That the conditions find the right rows, a fake cannot show: the way from the
// site to the trash and back is in e2e/trash.spec.ts.
function setup({ found = true, old = [] as object[] } = {}) {
  const property = {
    updateManyAndReturn: vi
      .fn()
      .mockResolvedValue(found ? [{ slug: 'villa' }] : []),
    // First what is old, then the plans in use, then the list.
    findMany: vi.fn().mockResolvedValue([]).mockResolvedValueOnce(old),
    deleteMany: vi.fn(),
  };
  const prisma = {
    property,
    propertyImage: { findMany: async () => [{ url: SHARED }] },
  };
  const service = new PropertiesService(prisma as unknown as PrismaService);
  return {
    properties: new PropertiesController(service),
    trash: new TrashController(service),
    property,
  };
}

describe('the trash', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    vi.mocked(del).mockClear();
    vi.stubEnv('REVALIDATE_SECRET', 'test');
    vi.stubGlobal(
      'fetch',
      fetchMock.mockReset().mockResolvedValue({ ok: true }),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('is for the admin only', () => {
    for (const target of [
      PropertiesController.prototype.remove,
      TrashController,
    ]) {
      expect(Reflect.getMetadata('__guards__', target)).toEqual([AdminGuard]);
    }
  });

  it.each([
    [
      'takes a property from the site',
      (s: ReturnType<typeof setup>) => s.properties.remove('p1'),
      { id: 'p1', deletedAt: null },
      NOW,
    ],
    [
      'gives it back within 30 days',
      (s: ReturnType<typeof setup>) => s.trash.restore('p1'),
      { id: 'p1', deletedAt: { gt: MONTH_AGO } },
      null,
    ],
  ])('%s and refreshes the site', async (_, act, where, deletedAt) => {
    const all = setup();
    await expect(act(all)).resolves.toEqual({ ok: true, refreshed: true });
    expect(all.property.updateManyAndReturn).toHaveBeenCalledExactlyOnceWith({
      where,
      data: { deletedAt },
      select: { slug: true },
    });
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      expect.stringContaining('tag=properties'),
      expect.stringContaining('tag=property-villa'),
    ]);
    expect(del).not.toHaveBeenCalled();

    fetchMock.mockClear();
    await expect(act(setup({ found: false }))).rejects.toThrow(
      NotFoundException,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('is emptied of what is older than 30 days, with its photos', async () => {
    const { properties, property } = setup({
      old: [
        { plan: PLAN, images: [{ url: PHOTO }, { url: '/images/a.png' }] },
        { plan: null, images: [{ url: SHARED }] },
      ],
    });
    await expect(properties.findAll('EN')).resolves.toEqual([]);
    expect(property.deleteMany).toHaveBeenCalledExactlyOnceWith({
      where: { deletedAt: { lte: MONTH_AGO } },
    });
    // Not the site's own, not one that another property has.
    expect(del).toHaveBeenCalledExactlyOnceWith(
      [PLAN, PHOTO],
      expect.anything(),
    );
  });

  it('does not break the list when it cannot be emptied', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { properties, property } = setup({
      old: [{ plan: PLAN, images: [] }],
    });
    property.deleteMany.mockRejectedValue(new Error('no answer'));
    property.findMany.mockResolvedValue([
      { id: 'p2', price: 1, translations: [], images: [] },
    ]);
    await expect(properties.findAll('EN')).resolves.toMatchObject([
      { id: 'p2' },
    ]);
    expect(log).toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();
  });
});
