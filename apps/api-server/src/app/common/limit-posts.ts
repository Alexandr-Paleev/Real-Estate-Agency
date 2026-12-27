import type { NextFunction, Request, Response } from 'express';

/**
 * Lets one address send at most `max` POST requests in any `windowMs`.
 * The times are in this process's memory: a restart forgets them, and each
 * instance of a Vercel function counts on its own.
 */
export function limitPosts(max: number, windowMs: number) {
  const passed = new Map<string, number[]>();
  let nextCleanup = 0;

  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'POST') return next();

    const now = Date.now();
    const recent = (times: number[]) => times.filter((t) => t > now - windowMs);
    if (now >= nextCleanup) {
      for (const [address, times] of passed) {
        if (recent(times).length === 0) passed.delete(address);
      }
      nextCleanup = now + windowMs;
    }

    const address = req.ip ?? '';
    const times = recent(passed.get(address) ?? []);
    if (times.length < max) {
      passed.set(address, [...times, now]);
      return next();
    }

    res.setHeader('Retry-After', Math.ceil((times[0] + windowMs - now) / 1000));
    res.status(429).json({
      statusCode: 429,
      message: 'Too many attempts. Try again later.',
    });
  };
}
