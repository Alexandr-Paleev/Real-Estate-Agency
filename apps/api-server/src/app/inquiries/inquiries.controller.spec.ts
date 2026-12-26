import { BadRequestException, NotFoundException } from '@nestjs/common';
import { inquirySchema } from '@real-estate-agency/db';
import { describe, expect, it, vi } from 'vitest';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { PrismaService } from '../prisma.service';
import { InquiriesController } from './inquiries.controller';

const inquiry = {
  propertyId: 'p1',
  name: 'Anna',
  contact: 'anna@example.com',
  message: 'Is it free in May?',
};

function setup(property: { id: string } | null) {
  const create = vi.fn();
  const prisma = {
    property: { findUnique: vi.fn().mockResolvedValue(property) },
    inquiry: { create },
  };
  const controller = new InquiriesController(
    prisma as unknown as PrismaService,
  );
  return { controller, create };
}

describe('InquiriesController', () => {
  it('stores an inquiry and gives nothing of it back', async () => {
    const { controller, create } = setup({ id: 'p1' });
    await expect(controller.create(inquiry)).resolves.toEqual({ ok: true });
    expect(create).toHaveBeenCalledWith({ data: inquiry });
  });

  it('answers 404 for an unknown property and stores nothing', async () => {
    const { controller, create } = setup(null);
    await expect(controller.create(inquiry)).rejects.toThrow(NotFoundException);
    expect(create).not.toHaveBeenCalled();
  });
});

describe('inquirySchema', () => {
  const parse = (body: unknown) =>
    new ZodValidationPipe(inquirySchema).transform(body, { type: 'body' });

  it('trims the fields and lets the message be empty', () => {
    expect(
      parse({
        propertyId: 'p1',
        name: ' Anna ',
        contact: ' +66 1 ',
        message: '',
      }),
    ).toEqual({
      propertyId: 'p1',
      name: 'Anna',
      contact: '+66 1',
      message: '',
    });
  });

  it('drops a field it does not know', () => {
    expect(parse({ ...inquiry, id: 'mine' })).toEqual(inquiry);
  });

  it.each([
    { name: '   ' },
    { contact: '' },
    { name: 'a'.repeat(101) },
    { contact: 'a'.repeat(201) },
    { message: 'a'.repeat(2001) },
    { propertyId: undefined },
  ])('refuses %o', (change) => {
    expect(() => parse({ ...inquiry, ...change })).toThrow(BadRequestException);
  });
});
