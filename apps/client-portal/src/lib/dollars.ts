const RATES = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml';

const PAUSE = 10 * 60 * 1000;

let pausedUntil = 0;

/**
 * Baht for one dollar. Null without an answer: then prices are in baht only.
 * Next.js keeps an answer but not its absence, and every page waits for this:
 * after a failure the bank is not asked for ten minutes.
 */
export async function getBahtPerDollar(): Promise<number | null> {
  if (Date.now() < pausedUntil) return null;
  const rate = await askTheBank();
  if (rate === null) pausedUntil = Date.now() + PAUSE;
  return rate;
}

/** From the daily rates of the European Central Bank: both are for one euro. */
async function askTheBank(): Promise<number | null> {
  try {
    const res = await fetch(RATES, {
      next: { revalidate: 24 * 3600 },
      signal: AbortSignal.timeout(2000), // the page waits for it
    });
    if (!res.ok) return null;
    const xml = await res.text();
    const perEuro = (currency: string) =>
      Number(
        xml.match(
          new RegExp(`currency=['"]${currency}['"] rate=['"]([\\d.]+)['"]`),
        )?.[1],
      );
    const rate = perEuro('THB') / perEuro('USD');
    return Number.isFinite(rate) && rate > 0 ? rate : null;
  } catch {
    return null;
  }
}

/** "about $1,320,000". Null in Thai, without a rate and for less than $5,000. */
export function inDollars(
  baht: number,
  lang: string,
  bahtPerDollar: number | null,
) {
  if (lang === 'TH' || !bahtPerDollar) return null;
  const dollars = Math.round(baht / bahtPerDollar / 10_000) * 10_000;
  if (!dollars) return null;
  return `${lang === 'RU' ? 'около' : 'about'} $${dollars.toLocaleString('en-US')}`;
}
