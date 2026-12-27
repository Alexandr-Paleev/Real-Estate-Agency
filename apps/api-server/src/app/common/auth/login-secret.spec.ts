import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const PASSWORD = 'длинная фраза для входа';

/** The module as a new instance of the API loads it. */
const newInstance = () => {
  vi.resetModules();
  return import('./admin-auth');
};

beforeEach(() => vi.stubEnv('ADMIN_PASSWORD', PASSWORD));
afterEach(() => vi.unstubAllEnvs());

it('a login holds in another instance with the same LOGIN_SECRET', async () => {
  vi.stubEnv('LOGIN_SECRET', 'one phrase');
  const token = (await newInstance()).logIn(PASSWORD);
  expect((await newInstance()).isValidToken(token)).toBe(true);
});

it('a login ends when LOGIN_SECRET changes', async () => {
  vi.stubEnv('LOGIN_SECRET', 'one phrase');
  const token = (await newInstance()).logIn(PASSWORD);
  vi.stubEnv('LOGIN_SECRET', 'another phrase');
  expect((await newInstance()).isValidToken(token)).toBe(false);
});

it.each([undefined, ''])(
  'with LOGIN_SECRET %j each instance has its own key',
  async (secret) => {
    vi.stubEnv('LOGIN_SECRET', secret);
    const token = (await newInstance()).logIn(PASSWORD);
    expect((await newInstance()).isValidToken(token)).toBe(false);
  },
);
