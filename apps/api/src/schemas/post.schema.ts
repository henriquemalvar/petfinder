import { PetGender, PetSize } from '@prisma/client';
import { z } from 'zod';

export const postTypeEnum = z.enum(['LOST', 'FOUND', 'ADOPTION']);
export const postStatusEnum = z.enum(['ACTIVE', 'RESOLVED', 'CANCELED']);

export const createPostSchema = z.object({
  body: z.object({
    title: z.string().trim().min(3, 'Título deve ter no mínimo 3 caracteres').max(160),
    content: z.string().trim().min(10, 'Conteúdo deve ter no mínimo 10 caracteres').max(5000),
    petId: z.string().uuid('ID de pet inválido'),
    type: postTypeEnum,
    status: postStatusEnum.optional().default('ACTIVE'),
    sharePhonePublicly: z.boolean().optional()
  })
});

export const updatePostSchema = z.object({
  body: createPostSchema.shape.body.omit({ petId: true }).partial()
});

const optionalQueryString = z.preprocess(
  (v) => (v === '' ? undefined : v),
  z.string().trim().max(200).optional()
);

const optionalPositiveInt = (max: number) =>
  z.preprocess(
    (v) => (v === '' || v === undefined ? undefined : Number(v)),
    z.number().int().positive().max(max).optional()
  );

export const listPostsQuerySchema = z.object({
  query: z.object({
    type: z.preprocess((v) => (v === '' ? undefined : v), postTypeEnum.optional()),
    status: z.preprocess((v) => (v === '' ? undefined : v), postStatusEnum.optional()),
    location: optionalQueryString,
    petType: optionalQueryString,
    petGender: z.preprocess((v) => (v === '' ? undefined : v), z.nativeEnum(PetGender).optional()),
    petSize: z.preprocess((v) => (v === '' ? undefined : v), z.nativeEnum(PetSize).optional()),
    userId: z.preprocess((v) => (v === '' ? undefined : v), z.string().uuid('ID de usuário inválido').optional()),
    search: optionalQueryString,
    page: optionalPositiveInt(10000),
    limit: optionalPositiveInt(100)
  })
});

export const postIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('ID de post inválido')
  })
});

export const userIdParamSchema = z.object({
  params: z.object({
    userId: z.string().uuid('ID de usuário inválido')
  })
});

export const petIdParamSchema = z.object({
  params: z.object({
    petId: z.string().uuid('ID de pet inválido')
  })
});

export type CreatePostInput = z.infer<typeof createPostSchema>['body'];
export type UpdatePostInput = z.infer<typeof updatePostSchema>['body'];
export type ListPostsQueryInput = z.infer<typeof listPostsQuerySchema>['query'];