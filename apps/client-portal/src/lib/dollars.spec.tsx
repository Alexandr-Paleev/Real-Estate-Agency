import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BahtPerDollar, Price } from '@/components/price';
import { inDollars } from './dollars';

// As the bank gave it on 29 December 2026.
const RATES = `<Cube><Cube time='2026-12-29'>
  <Cube currency='USD' rate='1.0662'/>
  <Cube currency='JPY' rate='173.57'/>
  <Cube currency='THB' rate='36.224'/>
</Cube></Cube>`;

describe('the rate of the bank', () => {
  // Afresh for each test: the module remembers a failure.
  let getBahtPerDollar: typeof import('./dollars').getBahtPerDollar;
  beforeEach(async () => {
    vi.resetModules();
    ({ getBahtPerDollar } = await import('./dollars'));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('is counted from the two rates for one euro', async () => {
    vi.stubGlobal('fetch', async () => new Response(RATES));
    expect(await getBahtPerDollar()).toBeCloseTo(33.975, 3);
  });

  it.each([
    ['an error', async () => new Response(RATES, { status: 503 })],
    ['another page', async () => new Response('<html>Maintenance</html>')],
    [
      'no baht',
      async () => new Response(RATES.replace("currency='THB'", "currency='X'")),
    ],
    [
      'half of the page',
      async () => new Response(RATES.slice(0, RATES.indexOf('6.224'))),
    ],
    ['a zero', async () => new Response(RATES.replace('1.0662', '0'))],
    ['no number', async () => new Response(RATES.replace("'36.224'", "'...'"))],
    [
      'no answer',
      async () => {
        throw new DOMException('timed out', 'TimeoutError');
      },
    ],
  ])('is null after %s', async (_, answer) => {
    vi.stubGlobal('fetch', answer);
    expect(await getBahtPerDollar()).toBeNull();
  });

  it('is not asked for again for ten minutes after a failure', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(async () => new Response('', { status: 503 }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await getBahtPerDollar()).toBeNull();
    fetchMock.mockImplementation(async () => new Response(RATES));

    vi.advanceTimersByTime(9 * 60_000);
    expect(await getBahtPerDollar()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(60_000);
    expect(await getBahtPerDollar()).toBeCloseTo(33.975, 3);
  });

  it('is waited for two seconds at most', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    const fetchMock = vi.fn(async () => new Response(RATES));
    vi.stubGlobal('fetch', fetchMock);
    await getBahtPerDollar();
    expect(timeout).toHaveBeenCalledWith(2000);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ signal: timeout.mock.results[0].value }),
    );
    timeout.mockRestore();
  });
});

describe('a price', () => {
  it('is rounded to 10,000 dollars', () => {
    expect(inDollars(45_000_000, 'EN', 33.975)).toBe('about $1,320,000');
    expect(inDollars(8_000_000, 'RU', 33.975)).toBe('около $240,000');
    expect(inDollars(1, 'EN', 33.975)).toBeNull();
  });

  const shown = (lang: string, rate: number | null) =>
    renderToStaticMarkup(
      <BahtPerDollar value={rate}>
        <Price baht={45_000_000} lang={lang} className="" />
      </BahtPerDollar>,
    );

  it('has dollars under the baht, but not in Thai or without a rate', () => {
    expect(shown('EN', 33.975)).toMatch(/45,000,000.*about \$1,320,000/);
    for (const html of [shown('TH', 33.975), shown('EN', null)]) {
      expect(html).toContain('45,000,000');
      expect(html).not.toContain('$');
    }
  });
});
