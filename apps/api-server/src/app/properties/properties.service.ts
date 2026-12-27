import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma.service';
import { Property, Translation } from '@prisma/client';
import type { NewPropertyFormData } from '@real-estate-agency/db';

@Injectable()
export class PropertiesService {
  constructor(private prisma: PrismaService) {}

  async findAll(lang = 'EN') {
    const properties = await this.prisma.property.findMany({
      include: {
        translations: true,
        images: true,
      },
    });

    return properties.map((p) => this.mapProperty(p, lang));
  }

  private mapProperty(
    property: Property & {
      translations: Translation[];
      images: { url: string }[];
    },
    lang: string,
  ) {
    const { translations, images, ...rest } = property;

    const getContent = (field: string) => {
      const t =
        translations.find((t) => t.lang === lang && t.field === field) ||
        translations.find((t) => t.lang === 'EN' && t.field === field);
      return t?.content || '';
    };

    return {
      ...rest,
      title: getContent('title'),
      description: getContent('description'),
      images: images.map((img) => img.url),
    };
  }

  async findBySlug(slug: string, lang = 'EN') {
    const property = await this.prisma.property.findUnique({
      where: { slug },
      include: {
        translations: true,
        images: true,
      },
    });

    if (!property) return null;

    return this.mapProperty(property, lang);
  }

  async create(input: NewPropertyFormData) {
    const { title, description, imageUrl, ...rest } = input;
    const translations = Object.entries({ title, description }).flatMap(
      ([field, texts]) =>
        Object.entries(texts)
          .filter(([, content]) => content)
          .map(([lang, content]) => ({
            entityType: 'Property',
            lang,
            field,
            content,
          })),
    );

    const property = await this.prisma.property.create({
      data: {
        ...rest,
        slug: await this.freeSlug(title.EN),
        status: 'AVAILABLE',
        translations: { create: translations },
        images: { create: { url: imageUrl } },
      },
      include: { translations: true, images: true },
    });

    await this.revalidate(['properties', `property-${property.slug}`]);
    return this.mapProperty(property, 'EN');
  }

  private async freeSlug(title: string) {
    const slug =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 80)
        .replace(/^-|-$/g, '') || 'property';
    const taken = await this.prisma.property.findUnique({ where: { slug } });
    return taken ? `${slug}-${randomBytes(3).toString('hex')}` : slug;
  }

  async exists(id: string) {
    return (await this.prisma.property.count({ where: { id } })) > 0;
  }

  async update(
    id: string,
    data: { title?: string; price?: number },
    lang: string,
  ) {
    if (data.price !== undefined) {
      await this.prisma.property.update({
        where: { id },
        data: { price: data.price },
      });
    }

    if (data.title !== undefined) {
      const existingTranslation = await this.prisma.translation.findFirst({
        where: {
          entityId: id,
          entityType: 'Property',
          field: 'title',
          lang: lang,
        },
      });

      if (existingTranslation) {
        await this.prisma.translation.update({
          where: { id: existingTranslation.id },
          data: { content: data.title },
        });
      } else {
        await this.prisma.translation.create({
          data: {
            entityId: id,
            entityType: 'Property',
            field: 'title',
            lang: lang,
            content: data.title,
          },
        });
      }
    }

    const updatedProperty = await this.prisma.property.findUnique({
      where: { id },
      include: { translations: true },
    });

    // The list has one cache tag, each property's own page has another.
    const tags = ['properties'];
    if (updatedProperty) tags.push(`property-${updatedProperty.slug}`);
    await this.revalidate(tags);

    return updatedProperty;
  }

  private async revalidate(tags: string[]) {
    const clientPortalUrl =
      process.env.CLIENT_PORTAL_URL || 'http://localhost:4200';
    const revalidateSecret = process.env.REVALIDATE_SECRET;

    if (revalidateSecret) {
      for (const tag of tags) {
        try {
          await fetch(`${clientPortalUrl}/api/revalidate?tag=${tag}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${revalidateSecret}` },
          });
        } catch (error) {
          console.error('Failed to revalidate cache:', error);
        }
      }
    }
  }
}
