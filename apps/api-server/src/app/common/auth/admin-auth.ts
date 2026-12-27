import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';

const MIN_PASSWORD_LENGTH = 12;
const TOKEN_LIFETIME_MS = 8 * 60 * 60 * 1000;

// Without LOGIN_SECRET the key is new at every start: a restart of the API
// ends all logins.
const ownKey = randomBytes(32);

// Read at each use: Prisma loads .env after this module.
const sign = (end: string) =>
  createHmac('sha256', process.env.LOGIN_SECRET || ownKey)
    .update(end)
    .digest('hex');

// Hashed first: timingSafeEqual needs both sides to be of one length.
const same = (a: string, b: string) =>
  timingSafeEqual(
    createHash('sha256').update(a).digest(),
    createHash('sha256').update(b).digest(),
  );

/** A token for the admin panel: when it ends, and a signature of that. */
export function logIn(password: string): string {
  // Read at each login: Prisma loads .env after this module.
  const expected = process.env.ADMIN_PASSWORD ?? '';
  if (expected.length < MIN_PASSWORD_LENGTH) {
    throw new ServiceUnavailableException(
      `Login is off: set ADMIN_PASSWORD, at least ${MIN_PASSWORD_LENGTH} characters`,
    );
  }
  if (!same(password, expected)) {
    throw new UnauthorizedException('Wrong password');
  }
  const end = String(Date.now() + TOKEN_LIFETIME_MS);
  return `${end}.${sign(end)}`;
}

export function isValidToken(token: string): boolean {
  const [end, signature = ''] = token.split('.');
  return same(signature, sign(end)) && Date.now() < Number(end);
}
