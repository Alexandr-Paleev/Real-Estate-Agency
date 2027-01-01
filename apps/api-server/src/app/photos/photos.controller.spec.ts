import { del, put } from '@vercel/blob';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminGuard } from '../common/auth/admin.guard';
import type { PrismaService } from '../prisma.service';
import { PhotosController } from './photos.controller';

vi.mock('@vercel/blob', () => ({ del: vi.fn(), put: vi.fn() }));

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);

describe('uploading a photo', () => {
  const prisma = {
    propertyImage: { findMany: async () => [] },
    property: { findMany: async () => [] },
  } as unknown as PrismaService;
  const controller = new PhotosController(prisma);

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

  it('takes back what a closed form has uploaded', async () => {
    const url = 'https://store1.public.blob.vercel-storage.com/property-a1.jpg';
    await expect(controller.removeUnused({ urls: [url] })).resolves.toEqual({
      ok: true,
    });
    expect(del).toHaveBeenCalledWith([url], expect.anything());
  });

  it('is for the admin only', () => {
    expect(Reflect.getMetadata('__guards__', PhotosController)).toEqual([
      AdminGuard,
    ]);
  });
});
