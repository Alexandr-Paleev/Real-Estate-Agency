import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma.service';
import { InquiriesController } from './inquiries.controller';

const inquiry = {
  propertyId: 'p1',
  name: 'Anna',
  contact: 'anna@example.com',
  message: 'Is it free in May?',
};

function setup() {
  const create = vi.fn();
  const controller = new InquiriesController({
    property: { findUnique: vi.fn().mockResolvedValue({ id: 'p1' }) },
    translation: {
      findFirst: vi.fn().mockResolvedValue({ content: 'Villa in Rawai' }),
    },
    inquiry: { create },
  } as unknown as PrismaService);
  return { controller, create };
}

describe('the message about a new inquiry', () => {
  const fetchMock = vi.fn();
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);

  beforeEach(() => {
    log.mockClear();
    vi.stubEnv('TELEGRAM_BOT_TOKEN', 'the-bot');
    vi.stubEnv('TELEGRAM_CHAT_ID', '42');
    vi.stubEnv('ADMIN_PANEL_URL', 'https://admin.example.com');
    vi.stubGlobal('fetch', fetchMock.mockReset());
    fetchMock.mockResolvedValue(new Response('{}'));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('names the property and nothing of the visitor', async () => {
    const { controller } = setup();
    await controller.create(inquiry);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, { body }] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.telegram.org/botthe-bot/sendMessage');
    expect(JSON.parse(body)).toMatchObject({
      chat_id: '42',
      text: 'New inquiry: Villa in Rawai\nhttps://admin.example.com',
    });
    for (const secret of [inquiry.name, inquiry.contact, inquiry.message]) {
      expect(body).not.toContain(secret);
    }
  });

  it.each([
    ['refuses', () => Promise.resolve(new Response('', { status: 401 }))],
    ['is down', () => Promise.reject(new TypeError('no way to bot the-bot'))],
  ])('does not matter to the visitor when Telegram %s', async (_, answer) => {
    fetchMock.mockImplementation(answer);
    const { controller, create } = setup();
    await expect(controller.create(inquiry)).resolves.toEqual({ ok: true });
    expect(create).toHaveBeenCalled();
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls.flat().join(' ')).not.toContain('the-bot');
  });

  it.each(['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'])(
    'is not sent without %s',
    async (name) => {
      vi.stubEnv(name, '');
      const { controller } = setup();
      await expect(controller.create(inquiry)).resolves.toEqual({ ok: true });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );
});
