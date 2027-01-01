import { del } from '@vercel/blob';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma.service';
import { deleteUnusedPhotos } from './delete-unused-photos';

vi.mock('@vercel/blob', () => ({ del: vi.fn() }));

const photo = (name: string) =>
  `https://store1.public.blob.vercel-storage.com/property-${name}.jpg`;

function setup({ images = [] as string[], plans = [] as string[] } = {}) {
  const findImages = vi.fn().mockResolvedValue(images.map((url) => ({ url })));
  const findPlans = vi.fn().mockResolvedValue(plans.map((plan) => ({ plan })));
  const prisma = {
    propertyImage: { findMany: findImages },
    property: { findMany: findPlans },
  } as unknown as PrismaService;
  return { prisma, findImages };
}

describe('deleting the photos no property shows', () => {
  beforeEach(() => {
    vi.mocked(del).mockReset();
  });

  it('keeps what a property still has as a photo or as a plan', async () => {
    const { prisma } = setup({ images: [photo('a')], plans: [photo('b')] });
    await deleteUnusedPhotos(
      prisma,
      ['a', 'b', 'c', 'c'].map((name) => photo(name)),
    );
    expect(vi.mocked(del).mock.calls.map(([urls]) => urls)).toEqual([
      [photo('c')],
    ]);
  });

  it.each([
    ['the site’s own', '/images/villa_rawai.png'],
    ['another site’s', 'https://example.com/property-a.jpg'],
    [
      'one with our host in its name only',
      `https://example.com/?x=${photo('a')}`,
    ],
    [
      'another file of the storage',
      'https://store1.public.blob.vercel-storage.com/backup.zip',
    ],
    ['no plan', null],
  ])('leaves %s alone', async (_name, address) => {
    const { prisma, findImages } = setup();
    await deleteUnusedPhotos(prisma, [address]);
    expect(findImages).not.toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();
  });

  it.each(['the storage', 'the database'])(
    'does not fail the request when %s does not answer',
    async (who) => {
      const { prisma, findImages } = setup();
      const log = vi.spyOn(console, 'error').mockImplementation(() => {});
      const silent = who === 'the storage' ? vi.mocked(del) : findImages;
      silent.mockRejectedValue(new Error('no answer'));
      await expect(
        deleteUnusedPhotos(prisma, [photo('a')]),
      ).resolves.toBeUndefined();
      expect(log).toHaveBeenCalled();
      // Not known to be unused: not deleted.
      if (who === 'the database') expect(del).not.toHaveBeenCalled();
      log.mockRestore();
    },
  );
});
