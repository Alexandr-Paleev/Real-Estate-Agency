import { put } from '@vercel/blob';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminGuard } from '../common/auth/admin.guard';
import { PhotosController } from './photos.controller';

vi.mock('@vercel/blob', () => ({ put: vi.fn() }));

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);

describe('uploading a photo', () => {
  const controller = new PhotosController();

  beforeEach(() => {
    vi.stubEnv('BLOB_STORE_ID', 'store_test');
    vi.stubEnv('BLOB_READ_WRITE_TOKEN', '');
    vi.mocked(put)
      .mockReset()
      .mockResolvedValue({ url: 'https://photos.example/a.jpg' } as never);
  });
  afterEach(() => vi.unstubAllEnvs());

  it('stores it under a name nobody can guess', async () => {
    expect(await controller.upload(jpeg)).toEqual({
      url: 'https://photos.example/a.jpg',
    });
    expect(put).toHaveBeenCalledWith(
      'property.jpg',
      jpeg,
      expect.objectContaining({
        addRandomSuffix: true,
        contentType: 'image/jpeg',
      }),
    );
  });

  it.each([
    ['another file', Buffer.from('<svg onload="alert(1)">')],
    ['one byte', Buffer.from([0xff])],
    ['nothing', Buffer.alloc(0)],
    ['no body', undefined],
    ['JSON', { photo: 'x' }],
  ])('refuses %s', async (_name, body) => {
    await expect(controller.upload(body)).rejects.toMatchObject({
      status: 400,
    });
    expect(put).not.toHaveBeenCalled();
  });

  it('says so when no storage is connected', async () => {
    vi.stubEnv('BLOB_STORE_ID', '');
    await expect(controller.upload(jpeg)).rejects.toMatchObject({
      status: 503,
    });
  });

  it('is for the admin only', () => {
    expect(Reflect.getMetadata('__guards__', PhotosController)).toEqual([
      AdminGuard,
    ]);
  });
});
