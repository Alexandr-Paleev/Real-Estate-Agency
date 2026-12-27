import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as route from './route';

const revalidateTag = vi.hoisted(() => vi.fn());
vi.mock('next/cache', () => ({ revalidateTag }));

const ask = (query: string, authorization?: string) =>
  route.POST(
    new NextRequest(`http://portal/api/revalidate${query}`, {
      method: 'POST',
      headers: authorization ? { authorization } : {},
    }),
  );

describe('POST /api/revalidate', () => {
  beforeEach(() => vi.stubEnv('REVALIDATE_SECRET', 'right'));
  afterEach(() => {
    vi.unstubAllEnvs();
    revalidateTag.mockReset();
  });

  it('refreshes the tag for the right secret', async () => {
    expect((await ask('?tag=properties', 'Bearer right')).status).toBe(200);
    expect(revalidateTag.mock.calls[0][0]).toBe('properties');
  });

  it.each([
    ['none', '?tag=properties', undefined],
    ['a wrong one', '?tag=properties', 'Bearer wrong'],
    ['one in the address', '?tag=properties&secret=right', undefined],
  ])('refuses %s', async (_, query, authorization) => {
    expect((await ask(query, authorization)).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('refuses everything when no secret is set', async () => {
    vi.stubEnv('REVALIDATE_SECRET', '');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await ask('?tag=properties', 'Bearer ')).status).toBe(500);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('needs a tag', async () => {
    expect((await ask('', 'Bearer right')).status).toBe(400);
  });

  it('cannot be asked with a link', () => {
    expect(route).not.toHaveProperty('GET');
  });
});
