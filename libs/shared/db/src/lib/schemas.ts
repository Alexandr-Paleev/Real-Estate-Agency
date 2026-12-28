import { z } from 'zod';

export const propertySchema = z.object({
  title: z.string().min(3, 'Title is too short'),
  price: z.number().min(0, 'Price must be positive'),
});

export type PropertyFormData = z.infer<typeof propertySchema>;

// English is required, the site falls back to it for the other two.
const translated = (min: number, max: number) =>
  z.object({
    EN: z.string().trim().min(min, 'Too short').max(max, 'Too long'),
    RU: z.string().trim().max(max, 'Too long').optional(),
    TH: z.string().trim().max(max, 'Too long').optional(),
  });

const count = z.number().int().min(0).max(100).nullish();
const squareMetres = z.number().int().min(1).max(10_000_000).nullish();

const httpsUrl = z.url({ protocol: /^https$/, error: 'An https:// address' });

// The sample properties use files of the site itself: /images/name.png
const isPhoto = (address: string) =>
  /^\/images\/[\w-]+\.\w+$/.test(address) ||
  httpsUrl.safeParse(address).success;

const propertyFields = z.object({
  title: translated(3, 200),
  description: translated(1, 5000),
  type: z.enum(['VILLA', 'CONDO']),
  price: z.number().positive(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  bedrooms: count,
  bathrooms: count,
  area: squareMetres,
  landArea: squareMetres,
  tenure: z.enum(['FREEHOLD', 'LEASEHOLD']).nullish(),
  plan: z
    .string()
    .refine(isPhoto, { error: 'An https:// address or /images/name.png' })
    .nullish(),
});

export type PropertyFields = z.infer<typeof propertyFields>;

export const newPropertySchema = propertyFields.extend({ imageUrl: httpsUrl });

export type NewPropertyFormData = z.infer<typeof newPropertySchema>;

export const editPropertySchema = propertyFields.extend({
  status: z.enum(['AVAILABLE', 'SOLD']),
  images: z
    .array(z.string())
    .min(1, 'At least one photo')
    .max(20, 'At most 20 photos')
    .refine((all) => all.every(isPhoto), {
      error: 'Each line is an https:// address or /images/name.png',
    }),
});

export type EditPropertyFormData = z.infer<typeof editPropertySchema>;

export const inquirySchema = z.object({
  propertyId: z.string().min(1),
  name: z.string().trim().min(1).max(100),
  contact: z.string().trim().min(1).max(200),
  message: z.string().trim().max(2000),
});

export type InquiryFormData = z.infer<typeof inquirySchema>;

export const inquiryMarkSchema = z.object({ handled: z.boolean() });

export type InquiryMark = z.infer<typeof inquiryMarkSchema>;
