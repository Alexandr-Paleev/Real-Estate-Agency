import { z } from 'zod';

export const propertySchema = z.object({
  title: z.string().min(3, 'Title is too short'),
  price: z.number().min(0, 'Price must be positive'),
});

export type PropertyFormData = z.infer<typeof propertySchema>;

export const inquirySchema = z.object({
  propertyId: z.string().min(1),
  name: z.string().trim().min(1).max(100),
  contact: z.string().trim().min(1).max(200),
  message: z.string().trim().max(2000),
});

export type InquiryFormData = z.infer<typeof inquirySchema>;
