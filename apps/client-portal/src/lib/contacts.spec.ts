import { afterEach, expect, it, vi } from 'vitest';
import { chats } from './contacts';

afterEach(() => vi.unstubAllEnvs());

it('has a link for each messenger that is set', () => {
  vi.stubEnv('CONTACT_WHATSAPP', '+66 00 000 0000');
  vi.stubEnv('CONTACT_TELEGRAM', '@agency');
  vi.stubEnv('CONTACT_LINE', '@agency');
  const text = 'Villa & pool\nhttps://example.com';
  const written = 'text=Villa%20%26%20pool%0Ahttps%3A%2F%2Fexample.com';
  expect(chats(text)).toEqual([
    { name: 'WhatsApp', href: `https://wa.me/66000000000?${written}` },
    { name: 'Telegram', href: `https://t.me/agency?${written}` },
    {
      name: 'LINE',
      href: `https://line.me/R/oaMessage/%40agency/?${written}`,
    },
  ]);
});

it('has none for the others', () => {
  vi.stubEnv('CONTACT_TELEGRAM', 'agency');
  expect(chats('').map(({ name }) => name)).toEqual(['Telegram']);
});
