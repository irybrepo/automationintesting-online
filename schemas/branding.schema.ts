import { z } from 'zod';

export const brandingMapSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
});

export const brandingContactSchema = z.object({
  name: z.string(),
  phone: z.string(),
  email: z.string(),
});

export const brandingAddressSchema = z.object({
  line1: z.string(),
  line2: z.string(),
  postTown: z.string(),
  county: z.string(),
  postCode: z.string(),
});

export const brandingSchema = z.object({
  name: z.string(),
  map: brandingMapSchema,
  logoUrl: z.string(),
  description: z.string(),
  directions: z.string(),
  contact: brandingContactSchema,
  address: brandingAddressSchema,
});

export type BrandingMap = z.infer<typeof brandingMapSchema>;
export type BrandingContact = z.infer<typeof brandingContactSchema>;
export type BrandingAddress = z.infer<typeof brandingAddressSchema>;
export type Branding = z.infer<typeof brandingSchema>;
