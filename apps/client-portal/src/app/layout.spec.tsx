import { Analytics } from '@vercel/analytics/next';
import { Children, isValidElement, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RootLayout from './layout';

vi.mock('next/headers', () => ({ headers: async () => new Headers() }));

/** If the counter of visits is anywhere in what the layout returns. */
const counts = (node: ReactNode): boolean =>
  Children.toArray(node).some(
    (child) =>
      isValidElement<{ children?: ReactNode }>(child) &&
      (child.type === Analytics || counts(child.props.children)),
  );

describe('the counter of visits', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ['1', true],
    [undefined, false],
  ])('with VERCEL=%s is on the page: %s', async (vercel, expected) => {
    vi.stubEnv('VERCEL', vercel);
    expect(counts(await RootLayout({ children: null }))).toBe(expected);
  });
});
