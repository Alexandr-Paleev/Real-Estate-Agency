import { NextRequest, NextResponse } from 'next/server';
import { hasWordSearch, understand } from '@/lib/word-search';

const HOUR = 60 * 60 * 1000;
const MAX_PER_HOUR = 20;

// Searches by address in this hour. In this process's memory: each instance
// of a Vercel function counts on its own.
const searches = new Map<string, number>();
let countedSince = 0;

export async function POST(request: NextRequest) {
  if (!hasWordSearch()) return new NextResponse(null, { status: 404 });

  const words = (await request.json().catch(() => null))?.words;
  if (typeof words !== 'string' || !words.trim() || words.length > 200) {
    return new NextResponse(null, { status: 400 });
  }

  if (Date.now() - countedSince > HOUR) {
    searches.clear();
    countedSince = Date.now();
  }
  const address = request.headers.get('x-forwarded-for') ?? '';
  const count = (searches.get(address) ?? 0) + 1;
  searches.set(address, count);
  if (count > MAX_PER_HOUR) return new NextResponse(null, { status: 429 });

  try {
    return NextResponse.json(await understand(words));
  } catch (error) {
    console.error('Word search failed:', error);
    return new NextResponse(null, { status: 502 });
  }
}
