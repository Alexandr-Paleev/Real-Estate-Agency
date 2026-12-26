import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppController } from '../../app.controller';
import { PropertiesController } from '../../properties/properties.controller';
import { logIn } from './admin-auth';
import { AdminGuard } from './admin.guard';

const PASSWORD = 'длинная фраза для входа';

const canActivate = (authorization?: string) =>
  new AdminGuard().canActivate({
    switchToHttp: () => ({
      getRequest: () => ({ headers: { authorization } }),
    }),
  } as unknown as ExecutionContext);

describe('admin login', () => {
  beforeEach(() => vi.stubEnv('ADMIN_PASSWORD', PASSWORD));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it('lets in with the token the right password gives', () => {
    expect(canActivate(`Bearer ${logIn(PASSWORD)}`)).toBe(true);
  });

  it('gives nothing for a wrong password', () => {
    expect(() => logIn('something else')).toThrow(UnauthorizedException);
    expect(() => logIn('')).toThrow(UnauthorizedException);
  });

  it.each([undefined, '', 'Bearer ', 'Bearer .', `Bearer ${PASSWORD}`])(
    'refuses a request with the header %s',
    (header) => {
      expect(() => canActivate(header)).toThrow(UnauthorizedException);
    },
  );

  it('refuses a token whose end was moved', () => {
    const [end, signature] = logIn(PASSWORD).split('.');
    expect(() => canActivate(`Bearer ${Number(end) + 1}.${signature}`)).toThrow(
      UnauthorizedException,
    );
  });

  it('refuses a token after its eight hours', () => {
    vi.useFakeTimers();
    const token = logIn(PASSWORD);
    vi.advanceTimersByTime(8 * 60 * 60 * 1000 - 1);
    expect(canActivate(`Bearer ${token}`)).toBe(true);
    vi.advanceTimersByTime(1);
    expect(() => canActivate(`Bearer ${token}`)).toThrow(UnauthorizedException);
  });

  it.each(['', 'short'])('is off when ADMIN_PASSWORD is "%s"', (password) => {
    vi.stubEnv('ADMIN_PASSWORD', password);
    expect(() => logIn(password)).toThrow('ADMIN_PASSWORD');
  });

  it('guards the edit, and leaves reading and the login open', () => {
    const guards = (handler: object) =>
      Reflect.getMetadata('__guards__', handler) ?? [];
    expect(guards(PropertiesController.prototype.update)).toEqual([AdminGuard]);
    expect(guards(PropertiesController.prototype.findAll)).toEqual([]);
    expect(guards(AppController.prototype.logIn)).toEqual([]);
  });
});
