import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { config, middleware } from './middleware';

const site = 'https://example.com';
const open = (path: string) => middleware(new NextRequest(site + path)).headers;

describe('middleware', () => {
  it.each([
    ['/', '/en'],
    ['/?lang=RU', '/ru'],
    ['/?lang=XX', '/en'],
    ['/property/villa?lang=TH&a=1', '/th/property/villa?a=1'],
    ['/privacy', '/en/privacy'],
    ['/russia', '/en/russia'],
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
