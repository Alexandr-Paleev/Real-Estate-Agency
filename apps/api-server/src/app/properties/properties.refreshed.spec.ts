import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma.service';
import { PropertiesController } from './properties.controller';
import { PropertiesService } from './properties.service';

const input = {
  title: { EN: 'Villa', RU: '', TH: '' },
  description: { EN: 'Text.', RU: '', TH: '' },
  type: 'VILLA' as const,
  price: 1,
  lat: 7.9,
  lng: 98.3,
};

function setup() {
  const stored = { slug: 'villa', price: 1, translations: [], images: [] };
  const property = {
    create: vi.fn().mockResolvedValue(stored),
    update: vi.fn().mockResolvedValue(stored),
    delete: vi.fn(),
    findUnique: vi.fn().mockResolvedValue(null),
    count: vi.fn().mockResolvedValue(1),
  };
  const deleteMany = vi.fn().mockResolvedValue({ count: 0 });
  const prisma = {
    property,
    inquiry: { deleteMany },
    translation: { deleteMany },
    propertyImage: { findMany: async () => [], deleteMany },
    $queryRaw: vi.fn().mockResolvedValue([stored]),
    $transaction: (work: (client: unknown) => unknown) => work(prisma),
  };
  const controller = new PropertiesController(
    new PropertiesService(prisma as unknown as PrismaService),
  );
  return { controller, property };
}

type Setup = ReturnType<typeof setup>;
const ACTIONS: [
  'create' | 'update' | 'delete',
  (controller: Setup['controller']) => Promise<unknown>,
][] = [
  ['create', (c) => c.create({ ...input, imageUrl: 'https://example.com/1' })],
  [
    'update',
    (c) =>
      c.replace('p1', {
        ...input,
        status: 'SOLD',
        images: ['https://example.com/1'],
      }),
  ],
  ['delete', (c) => c.remove('p1')],
];

describe.each(ACTIONS)('the answer to a %s', (write, act) => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubEnv('REVALIDATE_SECRET', 'test');
    vi.stubGlobal('fetch', fetchMock.mockReset());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('says that the site was refreshed', async () => {
    fetchMock.mockResolvedValue({ ok: true });
    await expect(act(setup().controller)).resolves.toMatchObject({
      refreshed: true,
    });
  });

  it.each([
    ['refuses', () => fetchMock.mockResolvedValue({ ok: false, status: 401 })],
    ['does not answer', () => fetchMock.mockRejectedValue(new Error('down'))],
    [
      'takes only the first of the two tags',
      () =>
        fetchMock
          .mockResolvedValueOnce({ ok: true })
          .mockResolvedValueOnce({ ok: false, status: 500 }),
    ],
    [
      'takes only the second of the two tags',
      () =>
        fetchMock
          .mockResolvedValueOnce({ ok: false, status: 500 })
          .mockResolvedValueOnce({ ok: true }),
    ],
    [
      'cannot be asked: no secret',
      () => {
        fetchMock.mockResolvedValue({ ok: true });
        vi.stubEnv('REVALIDATE_SECRET', '');
      },
    ],
  ])('is saved and says so when the site %s', async (_, fail) => {
    fail();
    const { controller, property } = setup();
    await expect(act(controller)).resolves.toMatchObject({ refreshed: false });
    expect(property[write]).toHaveBeenCalledTimes(1);
  });
});
