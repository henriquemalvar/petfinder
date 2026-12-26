import { z } from 'zod';
import { safeImageUrlSchema } from './url.schema';

export const MAX_EXISTING_PASSWORD_LENGTH = 1024;

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Email inválido').max(254),
    password: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres').max(MAX_EXISTING_PASSWORD_LENGTH)
  })
});

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(3, 'O nome deve ter no mínimo 3 caracteres').max(120),
    email: z.string().trim().email('Email inválido').max(254),
    password: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres').max(72),
    whatsapp: z.string().trim().max(30).optional(),
    instagram: z.string().trim().max(100).optional(),
    contactPreference: z.enum(['WHATSAPP', 'INSTAGRAM']).optional(),
    avatar: safeImageUrlSchema.optional()
  })
});

export const googleLoginSchema = z.object({
  body: z.object({
    credential: z.string().min(1, 'Credential do Google é obrigatório').max(8192)
  })
});