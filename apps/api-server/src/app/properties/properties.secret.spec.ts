import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma.service';
import { PropertiesService } from './properties.service';

describe('the secret of the portal cache', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('goes in a header, not in the address, which servers log', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubEnv('REVALIDATE_SECRET', 'the-secret');
    vi.stubGlobal('fetch', fetchMock);
    const property = {
      update: vi.fn(),
      findUnique: vi.fn().mockResolvedValue(null),
    };

    await new PropertiesService({
      property,
    } as unknown as PrismaService).update('p1', {}, 'EN');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).not.toContain('the-secret');
    expect(init).toEqual({
      method: 'POST',
      headers: { Authorization: 'Bearer the-secret' },
      signal: expect.any(AbortSignal),
    });
  });
});
