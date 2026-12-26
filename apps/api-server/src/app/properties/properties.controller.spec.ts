import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PropertiesController } from './properties.controller';
import type { PropertiesService } from './properties.service';

function setup(property: { id: string } | null) {
  const service = {
    findBySlug: vi.fn().mockResolvedValue(property),
    exists: vi.fn().mockResolvedValue(property !== null),
    update: vi.fn().mockResolvedValue(property),
  };
  const controller = new PropertiesController(
    service as unknown as PropertiesService,
  );
  return { service, controller };
}

describe('PropertiesController', () => {
  it('answers 404 for an unknown slug', async () => {
    const { controller } = setup(null);
    await expect(controller.findBySlug('nope', 'EN')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('answers 404 to an edit of an unknown id and writes nothing', async () => {
    const { controller, service } = setup(null);
    await expect(
      controller.update('nope', { title: 'New title' }, 'EN'),
    ).rejects.toThrow(NotFoundException);
    expect(service.update).not.toHaveBeenCalled();
  });

  it('returns and edits a property that exists', async () => {
    const { controller, service } = setup({ id: 'p1' });
    await expect(controller.findBySlug('villa', 'EN')).resolves.toEqual({
      id: 'p1',
    });
    await controller.update('p1', { price: 2 }, 'EN');
    expect(service.update).toHaveBeenCalledWith('p1', { price: 2 }, 'EN');
  });
});
