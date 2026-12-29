import { afterEach, describe, expect, it, vi } from 'vitest';
import PropertyPage, { generateMetadata } from '@/app/property/[slug]/page';
import { getProperties } from './property';

const property = { id: '1', slug: 'some-villa', title: 'Villa', price: 1 };

/** The API's list, and what it says about the property now, not as kept. */
const answer = (list: Response, now = Response.json(property)) => {
  const fetchMock = vi.fn(async (url: string, { cache }: RequestInit) => {
    if (!url.includes('some-villa')) return list.clone();
    return cache === 'no-store' ? now.clone() : Response.json(property);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock as unknown as ReturnType<typeof vi.fn>;
};
const props = {
  params: Promise.resolve({ slug: 'some-villa' }),
  searchParams: Promise.resolve({ lang: 'EN' }),
};

describe('the answers of the API', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('are not an empty list when it fails', async () => {
    answer(new Response(null, { status: 500 }));
    await expect(getProperties('EN')).rejects.toThrow('500');
  });

  it('leave a property its page when only the list fails', async () => {
    answer(new Response(null, { status: 500 }));
    await expect(PropertyPage(props)).resolves.toBeTruthy();
  });

  it('leave a new property its page while the kept list lacks it', async () => {
    answer(Response.json([]), Response.json({ ...property, title: 'New' }));
    await expect(PropertyPage(props)).resolves.toBeTruthy();
    await expect(generateMetadata(props)).resolves.toMatchObject({
      title: expect.stringContaining('New'),
    });
  });

  it('take away a deleted property that its kept answer still has', async () => {
    answer(Response.json([]), new Response(null, { status: 404 }));
    await expect(PropertyPage(props)).rejects.toMatchObject({
      digest: 'NEXT_HTTP_ERROR_FALLBACK;404',
    });
    // Nor does its price stay in the title.
    await expect(generateMetadata(props)).resolves.toEqual({});
  });

  it('are asked for again after an hour, whatever happens to an edit', async () => {
    const fetchMock = answer(Response.json([property]));
    await PropertyPage(props);
    const asked = fetchMock.mock.calls.map(([url]) => new URL(url).pathname);
    expect(new Set(asked).size).toBe(2); // the property and the list
    for (const [, options] of fetchMock.mock.calls) {
      expect(options.next.revalidate).toBeGreaterThan(0);
      expect(options.next.revalidate).toBeLessThanOrEqual(3600);
    }
  });
});
