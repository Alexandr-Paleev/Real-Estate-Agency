import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';

const model = vi.fn();
const says = (content: unknown) =>
  model.mockImplementation(async () =>
    Response.json({ choices: [{ message: { content } }] }),
  );
const search = (words: unknown, address = '192.0.2.1') =>
  POST(
    new NextRequest('http://portal/api/search', {
      method: 'POST',
      headers: { 'x-forwarded-for': address },
      body: JSON.stringify({ words }),
    }),
  );

describe('POST /api/search', () => {
  beforeEach(() => {
    vi.stubEnv('CLOUDFLARE_ACCOUNT_ID', 'account');
    vi.stubEnv('CLOUDFLARE_API_TOKEN', 'made-up');
    vi.stubGlobal('fetch', model.mockReset());
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([
    ['text', JSON.stringify({ type: 'VILLA', beds: 3, max: 50000000 })],
    ['an object', { type: 'VILLA', beds: 3, max: 50000000 }],
  ])('gives the filters from an answer that is %s', async (_name, content) => {
    says(content);
    expect(await (await search('вилла, 3 спальни, до 50 млн')).json()).toEqual({
      type: 'VILLA',
      beds: 3,
      max: 50000000,
    });
    const { messages } = JSON.parse(model.mock.calls[0][1].body);
    expect(messages[1]).toEqual({
      role: 'user',
      content: 'вилла, 3 спальни, до 50 млн',
    });
  });

  it('drops what is not a filter', async () => {
    says({ type: 'CASTLE', beds: 2, max: 'cheap', saved: '1', sort: null });
    expect(await (await search('a castle')).json()).toEqual({ beds: 2 });
  });

  it.each([[''], ['  '], ['x'.repeat(201)], [42], [undefined]])(
    'does not ask the model about %j',
    async (words) => {
      expect((await search(words)).status).toBe(400);
      expect(model).not.toHaveBeenCalled();
    },
  );

  it('fails without a filter when the model does', async () => {
    model.mockResolvedValueOnce(new Response(null, { status: 429 }));
    expect((await search('villa')).status).toBe(502);
    says('Here is a villa!');
    expect((await search('villa')).status).toBe(502);
  });

  it('lets one address ask 20 times an hour', async () => {
    says({});
    const codes = [];
    for (let i = 0; i < 21; i++) {
      codes.push((await search('villa', '192.0.2.2')).status);
    }
    expect(codes.slice(19)).toEqual([200, 429]);
    expect((await search('villa', '192.0.2.3')).status).toBe(200);
  });

  it('is off without the key', async () => {
    vi.stubEnv('CLOUDFLARE_API_TOKEN', '');
    expect((await search('villa')).status).toBe(404);
  });
});
