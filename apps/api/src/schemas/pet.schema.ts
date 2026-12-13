import { PetGender, PetSize } from '@prisma/client';
import { z } from 'zod';

export const petGenderEnum = z.nativeEnum(PetGender);
export const petSizeEnum = z.nativeEnum(PetSize);

export const userIdParamSchema = z.object({
  params: z.object({
    userId: z.string().uuid('ID de usuário inválido')
  })
});

export const petIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('ID de pet inválido')
  })
});

const httpUrlSchema = z
  .string()
  .url('URL inválida')
  .refine((val) => val.startsWith('http://') || val.startsWith('https://'), 'URL deve usar http ou https');

export const createPetSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Nome deve ter no mínimo 2 caracteres').max(120),
    type: z.string().trim().min(2, 'Tipo deve ter no mínimo 2 caracteres').max(60),
    breed: z.string().trim().min(2, 'Raça deve ter no mínimo 2 caracteres').max(100),
    age: z.string().trim().min(1, 'Idade é obrigatória').max(40),
    gender: petGenderEnum,
    size: petSizeEnum,
    image: httpUrlSchema.optional(),
    description: z.string().trim().min(10, 'Descrição deve ter no mínimo 10 caracteres').max(5000),
    castrated: z.boolean(),
    vaccinated: z.boolean(),
    location: z.string().trim().min(2, 'Localização é obrigatória').max(200),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional()
  })
});

export const updatePetSchema = z.object({
  body: createPetSchema.shape.body.partial()
});

export type CreatePetInput = z.infer<typeof createPetSchema>['body'];
export type UpdatePetInput = z.infer<typeof updatePetSchema>['body']; 