import { del } from '@vercel/blob';
import type { PrismaService } from '../prisma.service';

// What POST /api/photos stores. Other addresses are not ours to delete.
const UPLOADED =
  /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/property-\w+\.jpg$/i;

/**
 * Deletes from the storage those of the photos that no property shows. It does
 * not throw: the change that left them is saved already.
 */
export async function deleteUnusedPhotos(
  prisma: PrismaService,
  addresses: (string | null | undefined)[],
) {
  const uploaded = [...new Set(addresses)].filter(
    (url): url is string => !!url && UPLOADED.test(url),
  );
  if (!uploaded.length) return;

  try {
    const [images, plans] = await Promise.all([
      prisma.propertyImage.findMany({
        where: { url: { in: uploaded } },
        select: { url: true },
      }),
      prisma.property.findMany({
        where: { plan: { in: uploaded } },
        select: { plan: true },
      }),
    ]);
    const used = new Set([
      ...images.map(({ url }) => url),
      ...plans.map(({ plan }) => plan),
    ]);
    const unused = uploaded.filter((url) => !used.has(url));
    if (!unused.length) return;
    // The admin waits for the answer.
    await del(unused, { abortSignal: AbortSignal.timeout(10_000) });
  } catch (error) {
    console.error('Failed to delete photos:', error);
  }
}
