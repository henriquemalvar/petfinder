import { describe, it, expect } from 'vitest';
import { listPostsQuerySchema, updatePostSchema } from '../post.schema';
import { updatePetSchema } from '../pet.schema';
import { updateUserSchema } from '../user.schema';

/**
 * Regressão do bug do partial(): fazer createSchema.partial() no objeto de
 * cima só torna a chave `body` opcional, deixando os campos internos
 * obrigatórios, o que quebrava qualquer PATCH/PUT parcial com 400. A forma
 * correta é partial() no shape.body. Estes testes exercitam o zod direto (sem
 * mock de repositório), que é justamente onde os testes de service não pegavam.
 */
describe('update schemas aceitam body parcial', () => {
  it('updatePostSchema aceita só status', () => {
    const parsed = updatePostSchema.parse({ body: { status: 'RESOLVED' } });
    expect(parsed.body.status).toBe('RESOLVED');
  });

  it('updatePostSchema descarta petId para impedir troca de pet', () => {
    const parsed = updatePostSchema.parse({
      body: { status: 'RESOLVED', petId: '11111111-1111-1111-1111-111111111111' },
    });
    expect(parsed.body).not.toHaveProperty('petId');
  });

  it('updatePetSchema aceita só name', () => {
    const parsed = updatePetSchema.parse({ body: { name: 'Rex' } });
    expect(parsed.body.name).toBe('Rex');
  });

  it('updateUserSchema aceita só contactPreference', () => {
    const parsed = updateUserSchema.parse({ body: { contactPreference: 'INSTAGRAM' } });
    expect(parsed.body.contactPreference).toBe('INSTAGRAM');
  });

  it('updateUserSchema descarta password e googleId contra mass assignment', () => {
    const parsed = updateUserSchema.parse({
      body: { name: 'João', password: 'hacked', googleId: 'evil-sub' },
    });
    expect(parsed.body).not.toHaveProperty('password');
    expect(parsed.body).not.toHaveProperty('googleId');
  });

  it('updateUserSchema aceita body vazio', () => {
    expect(() => updateUserSchema.parse({ body: {} })).not.toThrow();
  });

  it('updateUserSchema ainda valida os campos presentes e bloqueia esquemas ou hosts não permitidos', () => {
    expect(() => updateUserSchema.parse({ body: { avatar: 'nao-e-url' } })).toThrow();
    expect(() => updateUserSchema.parse({ body: { avatar: 'javascript:alert(1)' } })).toThrow();
    expect(() => updateUserSchema.parse({ body: { avatar: 'https://example.com/evil.jpg' } })).toThrow();
    expect(() =>
      updateUserSchema.parse({
        body: { avatar: 'https://res.cloudinary.com/demo/image/upload/v1/petfinder/ok.jpg' },
      }),
    ).not.toThrow();
    expect(() =>
      updateUserSchema.parse({ body: { contactPreference: 'TELEGRAM' } }),
    ).toThrow();
  });
});

describe('listPostsQuerySchema', () => {
  it('aceita filtros válidos e converte page/limit', () => {
    const parsed = listPostsQuerySchema.parse({
      query: { type: 'LOST', status: 'ACTIVE', page: '2', limit: '9', search: 'Rex' },
    });
    expect(parsed.query).toMatchObject({ type: 'LOST', status: 'ACTIVE', page: 2, limit: 9, search: 'Rex' });
  });

  it('recusa type fora do enum, page <= 0 ou page acima do teto', () => {
    expect(() => listPostsQuerySchema.parse({ query: { type: 'INVALIDO' } })).toThrow();
    expect(() => listPostsQuerySchema.parse({ query: { page: '0' } })).toThrow();
    expect(() => listPostsQuerySchema.parse({ query: { page: '999999999999' } })).toThrow();
    expect(() => listPostsQuerySchema.parse({ query: { limit: '-5' } })).toThrow();
  });
});
