import { z } from 'zod';
import { PetGender, PetSize } from '@prisma/client';
import { postTypeEnum } from './post.schema';
import { safeImageUrlSchema } from './url.schema';

export const createAnnouncementSchema = z.object({
  body: z.object({
    type: postTypeEnum,
    title: z.string().trim().min(3).max(160).optional(),
    content: z.string().trim().min(10).max(5000).optional(),
    pet: z.object({
      name: z.string().trim().min(2).max(120),
      type: z.string().trim().min(2).max(60),
      breed: z.string().trim().min(2).max(100),
      age: z.string().trim().min(1).max(40),
      gender: z.nativeEnum(PetGender),
      size: z.nativeEnum(PetSize),
      image: safeImageUrlSchema.optional(),
      description: z.string().trim().min(10).max(5000),
      castrated: z.boolean(),
      vaccinated: z.boolean(),
      location: z.string().trim().min(2).max(200),
      latitude: z.number().min(-90).max(90).optional(),
      longitude: z.number().min(-180).max(180).optional(),
    }),
    whatsapp: z.string().trim().max(30).optional(),
    instagram: z.string().trim().max(100).optional(),
    contactPreference: z.enum(['WHATSAPP', 'INSTAGRAM']).optional(),
    sharePhonePublicly: z.boolean().optional(),
  }),
});

export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>['body'];
