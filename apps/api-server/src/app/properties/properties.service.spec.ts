import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma.service';
import { PropertiesService } from './properties.service';

const stored = { id: 'p1', slug: 'villa-rawai', price: 1, translations: [] };

function serviceWith(property: typeof stored | null) {
  const prisma = {
    property: {
      update: vi.fn(),
      findUnique: vi.fn().mockResolvedValue(property),
    },
  };
  return new PropertiesService(prisma as unknown as PrismaService);
}

describe('PropertiesService.update: the client portal cache', () => {
  const fetchMock = vi.fn();
  const revalidatedTags = () =>
    fetchMock.mock.calls.map(([url]) => new URL(url).searchParams.get('tag'));

  beforeEach(() => {
    vi.stubEnv('REVALIDATE_SECRET', 'test');
    vi.stubGlobal('fetch', fetchMock.mockReset().mockResolvedValue({}));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('revalidates the list and the page of the edited property', async () => {
    await serviceWith(stored).update('p1', { price: 2 }, 'EN');

    // The tags client-portal puts on its fetches: src/app/page.tsx and
    // src/app/property/[slug]/page.tsx.
    expect(revalidatedTags().sort()).toEqual([
      'properties',
      'property-villa-rawai',
    ]);
  });

  it('still asks for the second tag when the first request fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    fetchMock.mockRejectedValueOnce(new Error('portal is down'));

    await serviceWith(stored).update('p1', { price: 2 }, 'EN');

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('revalidates only the list when there is no such property', async () => {
    await serviceWith(null).update('nope', {}, 'EN');

    expect(revalidatedTags()).toEqual(['properties']);
  });
});
