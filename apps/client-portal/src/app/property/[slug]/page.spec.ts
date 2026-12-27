import { afterEach, describe, expect, it, vi } from 'vitest';
import PropertyPage from './page';

const open = (response: Response) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
  return PropertyPage({ params: { slug: 'some-villa' }, searchParams: {} });
};
// What Next.js's notFound() throws; Next.js turns it into a 404 page.
const notFoundError = { digest: 'NEXT_HTTP_ERROR_FALLBACK;404' };

describe('PropertyPage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is a 404 when the API has no such property', async () => {
    await expect(
      open(new Response(null, { status: 404 })),
    ).rejects.toMatchObject(notFoundError);
  });

  it('is a 404 when the API answers with an empty body', async () => {
    await expect(open(new Response(''))).rejects.toMatchObject(notFoundError);
  });

  it('is an error, not a 404, when the API fails', async () => {
    await expect(open(new Response('{}', { status: 500 }))).rejects.toThrow(
      'Failed to fetch property: 500',
    );
  });

  it('renders a property the API has', async () => {
    const property = { id: '1', slug: 'some-villa', title: 'Villa', price: 1 };
    await expect(open(Response.json(property))).resolves.toBeTruthy();
  });
});
