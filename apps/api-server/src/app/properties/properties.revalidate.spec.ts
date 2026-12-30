import { afterEach, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma.service';
import { PropertiesService } from './properties.service';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('says in the log that the site has refused to refresh', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.stubEnv('REVALIDATE_SECRET', 'the-secret');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }));
  const property = {
    update: vi.fn(),
    findUnique: vi.fn().mockResolvedValue({ slug: 'some-villa' }),
  };

  await new PropertiesService({
    property,
  } as unknown as PrismaService).update('p1', { price: 1 }, 'EN');

  const lines = log.mock.calls.map((line) => line.join(' '));
  expect(lines).toHaveLength(2);
  expect(lines[0]).toContain('properties: 401');
  expect(lines[1]).toContain('property-some-villa: 401');
  expect(lines.join()).not.toContain('the-secret');
});
