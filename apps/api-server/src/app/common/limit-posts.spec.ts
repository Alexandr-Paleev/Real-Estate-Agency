import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { limitPosts } from './limit-posts';

const MINUTE = 60_000;

/** Sends requests through one limit of 3 a minute. */
function setup() {
  const limit = limitPosts(3, MINUTE);
  return (ip = '1.1.1.1', method = 'POST') => {
    const res = {
      setHeader: vi.fn(),
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    const next = vi.fn();
    limit(
      { ip, method } as Parameters<typeof limit>[0],
      res as unknown as Parameters<typeof limit>[1],
      next,
    );
    return { passed: next.mock.calls.length === 1, res };
  };
}

describe('limitPosts', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('lets the first ones pass and refuses the next with a reason', () => {
    const send = setup();
    expect([send(), send(), send()].map((r) => r.passed)).toEqual([
      true,
      true,
      true,
    ]);

    vi.advanceTimersByTime(MINUTE / 2);
    const { passed, res } = send();
    expect(passed).toBe(false);
    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.setHeader).toHaveBeenCalledWith('Retry-After', 30);
    expect(res.json).toHaveBeenCalledWith({
      statusCode: 429,
      message: 'Too many attempts. Try again later.',
    });
  });

  it('counts each address on its own', () => {
    const send = setup();
    for (let i = 0; i < 4; i++) send('1.1.1.1');
    expect(send('2.2.2.2').passed).toBe(true);
  });

  it('opens again when the time is over', () => {
    const send = setup();
    for (let i = 0; i < 4; i++) send();
    vi.advanceTimersByTime(MINUTE);
    expect(send().passed).toBe(true);
  });

  it('does not let twice as many through around a boundary', () => {
    const send = setup();
    send();
    vi.advanceTimersByTime(MINUTE - 1);
    send();
    send();
    vi.advanceTimersByTime(1);
    // Only the first one is a minute old by now.
    expect([send(), send()].map((r) => r.passed)).toEqual([true, false]);
  });

  it('counts only POST: not reads, not the browser asking about CORS', () => {
    const send = setup();
    for (let i = 0; i < 5; i++) {
      expect(send('1.1.1.1', 'GET').passed).toBe(true);
      expect(send('1.1.1.1', 'OPTIONS').passed).toBe(true);
    }
    expect(send().passed).toBe(true);
  });
});
