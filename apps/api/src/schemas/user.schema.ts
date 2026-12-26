import { z } from 'zod';
import { MAX_EXISTING_PASSWORD_LENGTH } from './auth.schema';
import { safeImageUrlSchema } from './url.schema';

export const createUserSchema = z.object({
  body: z.object({
    name: z.string().trim().min(3, 'Nome deve ter no mínimo 3 caracteres').max(120),
    email: z.string().trim().email('Email inválido').max(254),
    password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres').max(72),
    avatar: safeImageUrlSchema.optional(),
    whatsapp: z.string().trim().max(30).optional(),
    instagram: z.string().trim().max(100).optional(),
    contactPreference: z.enum(['WHATSAPP', 'INSTAGRAM']).optional(),
    address: z.string().trim().max(300).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional()
  })
});

export const updateUserSchema = z.object({
  body: createUserSchema.shape.body.omit({ password: true }).partial()
});

export const userIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('ID de usuário inválido')
  })
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Informe a senha atual').max(MAX_EXISTING_PASSWORD_LENGTH),
    newPassword: z.string().min(6, 'A nova senha deve ter no mínimo 6 caracteres').max(72)
  })
});

export const deleteUserSchema = z.object({
  body: z
    .object({
      password: z.string().max(MAX_EXISTING_PASSWORD_LENGTH).optional()
    })
    .optional()
});

export type CreateUserInput = z.infer<typeof createUserSchema>['body'];
export type UpdateUserInput = z.infer<typeof updateUserSchema>['body'];
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>['body'];