import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { deleteUnusedPhotos } from '../photos/delete-unused-photos';
import { PrismaService } from '../prisma.service';
import { Property, Translation } from '@prisma/client';
import type {
  EditPropertyFormData,
  NewPropertyFormData,
  PropertyFields,
} from '../../../../../libs/shared/db/src';

// The first photo is the main one on the site.
const PHOTOS = { orderBy: { position: 'asc' } } as const;

/** The rows to store. An empty text gets none: the site falls back to EN. */
const translationRows = ({
  title,
  description,
}: Pick<PropertyFields, 'title' | 'description'>) =>
  Object.entries({ title, description }).flatMap(([field, texts]) =>
    Object.entries(texts)
      .filter(([, content]) => content)
      .map(([lang, content]) => ({
        entityType: 'Property',
        lang,
        field,
        content,
      })),
  );

@Injectable()
export class PropertiesService {
  constructor(private prisma: PrismaService) {}

  async findAll(lang = 'EN') {
    const properties = await this.prisma.property.findMany({
      // Postgres returns rows in no fixed order: an edit would move one.
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      include: {
        translations: true,
        images: PHOTOS,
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
      price: Number(rest.price), // Prisma's Decimal is a string in JSON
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
        images: PHOTOS,
      },
    });

    if (!property) return null;

    return this.mapProperty(property, lang);
  }

  async create(input: NewPropertyFormData) {
    const { title, description, imageUrl, ...rest } = input;

    const property = await this.prisma.property.create({
      data: {
        ...rest,
        slug: await this.freeSlug(title.EN),
        status: 'AVAILABLE',
        translations: { create: translationRows({ title, description }) },
        images: { create: { url: imageUrl } },
      },
      include: { translations: true, images: PHOTOS },
    });

    const tags = ['properties', `property-${property.slug}`];
    const refreshed = await this.revalidate(tags);
    return { ...this.mapProperty(property, 'EN'), refreshed };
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

  /** Everything the edit form shows, with an empty text where none is stored. */
  async findForEdit(id: string) {
    const property = await this.prisma.property.findUnique({
      where: { id },
      include: { translations: true, images: PHOTOS },
    });
    if (!property) return null;

    const texts = (field: string) => {
      const text = (lang: string) =>
        property.translations.find((t) => t.lang === lang && t.field === field)
          ?.content ?? '';
      return { EN: text('EN'), RU: text('RU'), TH: text('TH') };
    };
    return {
      title: texts('title'),
      description: texts('description'),
      type: property.type,
      status: property.status,
      price: Number(property.price),
      lat: property.lat,
      lng: property.lng,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      area: property.area,
      landArea: property.landArea,
      tenure: property.tenure,
      plan: property.plan,
      images: property.images.map((image) => image.url),
    };
  }

  /**
   * The slug stays: links to the page keep working. Uploaded photos that are
   * taken out are deleted. Says whether the site was refreshed.
   */
  async replace(id: string, input: EditPropertyFormData) {
    const { title, description, images, ...rest } = input;
    const before = await this.prisma.property.findUnique({
      where: { id },
      select: { plan: true, images: { select: { url: true } } },
    });
    const { slug } = await this.prisma.property.update({
      where: { id },
      data: {
        ...rest,
        translations: {
          deleteMany: { field: { in: ['title', 'description'] } },
          create: translationRows({ title, description }),
        },
        images: {
          deleteMany: {},
          create: images.map((url, position) => ({ url, position })),
        },
      },
    });
    const refreshed = await this.revalidate(['properties', `property-${slug}`]);
    // The site is asked first to drop the page that shows them.
    await deleteUnusedPhotos(this.prisma, [
      before?.plan,
      ...(before?.images ?? []).map(({ url }) => url),
    ]);
    return refreshed;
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

  /**
   * Deletes a property with all that belongs to it, or nothing: when it has
   * another number of inquiries than the admin agreed to, the answer is a 409
   * with that number. Its uploaded photos go too. Says whether the site was
   * refreshed.
   */
  async remove(id: string, agreedInquiries: number) {
    const { slug, photos } = await this.prisma.$transaction(async (tx) => {
      // The lock holds back an inquiry sent at this moment: it is either
      // counted below or finds no property.
      const [property] = await tx.$queryRaw<
        { slug: string; plan: string | null }[]
      >`
        SELECT slug, plan FROM "Property" WHERE id = ${id} FOR UPDATE`;
      if (!property) throw new NotFoundException('Property not found');

      const { count } = await tx.inquiry.deleteMany({
        where: { propertyId: id },
      });
      // Thrown inside the transaction: the inquiries come back.
      if (count !== agreedInquiries) {
        throw new ConflictException({ inquiries: count });
      }
      await tx.translation.deleteMany({ where: { entityId: id } });
      const images = await tx.propertyImage.findMany({
        where: { propertyId: id },
        select: { url: true },
      });
      await tx.propertyImage.deleteMany({ where: { propertyId: id } });
      await tx.property.delete({ where: { id } });
      return {
        slug: property.slug,
        photos: [property.plan, ...images.map(({ url }) => url)],
      };
    });
    const refreshed = await this.revalidate(['properties', `property-${slug}`]);
    await deleteUnusedPhotos(this.prisma, photos);
    return refreshed;
  }

  /**
   * Asks the site to drop its kept answers. False when it did not: the change
   * is saved, but the site can show the old data for about an hour.
   */
  private async revalidate(tags: string[]): Promise<boolean> {
    const clientPortalUrl =
      process.env.CLIENT_PORTAL_URL || 'http://localhost:4200';
    const revalidateSecret = process.env.REVALIDATE_SECRET;
    if (!revalidateSecret) return false;

    // For all tags together: the admin waits for the answer.
    const signal = AbortSignal.timeout(10_000);
    let refreshed = true;
    for (const tag of tags) {
      try {
        const res = await fetch(
          `${clientPortalUrl}/api/revalidate?tag=${tag}`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${revalidateSecret}` },
            signal,
          },
        );
        if (!res.ok) throw new Error(`${tag}: ${res.status}`);
      } catch (error) {
        console.error('Failed to revalidate cache:', error);
        refreshed = false;
      }
    }
    return refreshed;
  }
}
