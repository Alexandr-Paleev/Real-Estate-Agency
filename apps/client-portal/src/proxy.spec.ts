import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { config, proxy } from './proxy';

const site = 'https://example.com';
const open = (path: string) => proxy(new NextRequest(site + path)).headers;

describe('proxy', () => {
  it.each([
    ['/', '/en'],
    ['/?lang=RU', '/ru'],
    ['/?lang=XX', '/en'],
    ['/property/villa?lang=TH&a=1', '/th/property/villa?a=1'],
    ['/privacy', '/en/privacy'],
    ['/russia', '/en/russia'],
    ['/RU', '/ru'],
    ['/Ru/property/villa?a=1', '/ru/property/villa?a=1'],
  ])('sends %s to %s', (from, to) => {
    expect(open(from).get('location')).toBe(site + to);
  });

  it.each([
    ['/en', '/?lang=EN'],
    ['/ru/property/villa?a=1', '/property/villa?a=1&lang=RU'],
    // The address decides, not an old parameter in it.
    ['/th/privacy?lang=RU', '/privacy?lang=TH'],
  ])('shows for %s the page %s', (from, to) => {
    expect(open(from).get('x-middleware-rewrite')).toBe(site + to);
  });

  it.each(['/_vercel/insights/view', '/0a1b2c/view'])(
    'lets the counter of visits send to %s',
    (path) => {
      const visit = new NextRequest(site + path, { method: 'POST' });
      const { headers } = proxy(visit);
      expect(headers.get('location')).toBeNull();
      expect(headers.get('x-middleware-next')).toBe('1');
    },
  );

  it('leaves the API and files alone', () => {
    const matcher = new RegExp(`^${config.matcher}$`);
    for (const path of ['/api/revalidate', '/_next/a', '/images/a.png']) {
      expect(path).not.toMatch(matcher);
    }
    for (const path of ['/', '/ru', '/property/villa']) {
      expect(path).toMatch(matcher);
    }
  });
});
