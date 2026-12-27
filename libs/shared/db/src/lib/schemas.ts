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

export const newPropertySchema = z.object({
  title: translated(3, 200),
  description: translated(1, 5000),
  type: z.enum(['VILLA', 'CONDO']),
  price: z.number().positive(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  imageUrl: z.url({ protocol: /^https$/, error: 'An https:// address' }),
});

export type NewPropertyFormData = z.infer<typeof newPropertySchema>;

export const inquirySchema = z.object({
  propertyId: z.string().min(1),
  name: z.string().trim().min(1).max(100),
  contact: z.string().trim().min(1).max(200),
  message: z.string().trim().max(2000),
});

export type InquiryFormData = z.infer<typeof inquirySchema>;
