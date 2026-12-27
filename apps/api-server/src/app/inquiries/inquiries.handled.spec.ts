import { BadRequestException, NotFoundException } from '@nestjs/common';
import { inquiryMarkSchema, inquirySchema } from '@real-estate-agency/db';
import { describe, expect, it, vi } from 'vitest';
import { AdminGuard } from '../common/auth/admin.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { PrismaService } from '../prisma.service';
import { InquiriesController } from './inquiries.controller';

function setup(found: number) {
  const updateMany = vi.fn().mockResolvedValue({ count: found });
  const controller = new InquiriesController({
    inquiry: { updateMany },
  } as unknown as PrismaService);
  return { controller, updateMany };
}

describe('marking an inquiry as handled', () => {
  it('is for the admin only', () => {
    expect(
      Reflect.getMetadata('__guards__', InquiriesController.prototype.mark),
    ).toEqual([AdminGuard]);
  });

  it.each([true, false])('stores %s for that inquiry', async (handled) => {
    const { controller, updateMany } = setup(1);
    await expect(controller.mark('i1', { handled })).resolves.toEqual({
      ok: true,
    });
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 'i1' },
      data: { handled },
    });
  });

  it('answers 404 for an unknown id', async () => {
    const { controller } = setup(0);
    await expect(controller.mark('no', { handled: true })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('gives the mark in the list', async () => {
    const row = { id: 'i1', property: { translations: [] } };
    const findMany = vi.fn().mockResolvedValue([
      { ...row, handled: true },
      { ...row, handled: false },
    ]);
    const controller = new InquiriesController({
      inquiry: { findMany },
    } as unknown as PrismaService);
    const list = await controller.findAll();
    expect(list.map((inquiry) => inquiry.handled)).toEqual([true, false]);
  });

  const parse = (body: unknown) =>
    new ZodValidationPipe(inquiryMarkSchema).transform(body, { type: 'body' });

  it('changes the mark and nothing else of the inquiry', () => {
    expect(parse({ handled: true, contact: 'x' })).toEqual({ handled: true });
  });

  it.each([{}, { handled: 'false' }, { handled: null }, undefined])(
    'refuses %o',
    (body) => {
      expect(() => parse(body)).toThrow(BadRequestException);
    },
  );

  it('cannot be set by a visitor', () => {
    const inquiry = { propertyId: 'p1', name: 'A', contact: '1', message: '' };
    expect(inquirySchema.parse({ ...inquiry, handled: true })).toEqual(inquiry);
  });
});
