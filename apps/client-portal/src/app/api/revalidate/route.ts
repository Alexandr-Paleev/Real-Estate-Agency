import { createHash, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';

// Hashed first: timingSafeEqual needs both sides to be of one length.
const same = (a: string, b: string) =>
  timingSafeEqual(
    createHash('sha256').update(a).digest(),
    createHash('sha256').update(b).digest(),
  );

export async function POST(request: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  const tag = request.nextUrl.searchParams.get('tag');

  if (!secret) {
    console.error('REVALIDATE_SECRET is not configured');
    return NextResponse.json(
      { message: 'Server configuration error' },
      { status: 500 },
    );
  }

  const authorization = request.headers.get('authorization') ?? '';
  if (!same(authorization, `Bearer ${secret}`)) {
    return NextResponse.json({ message: 'Invalid secret' }, { status: 401 });
  }

  if (!tag) {
    return NextResponse.json({ message: 'Missing tag param' }, { status: 400 });
  }

  // Not 'max': with it the first visitor after an edit gets the old page.
  revalidateTag(tag, { expire: 0 });

  return NextResponse.json({ revalidated: true, now: Date.now() });
}
