import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from '../auth.schema';
import { changePasswordSchema, deleteUserSchema } from '../user.schema';

const longPassword = 'a'.repeat(80);

describe('limite de tamanho da senha', () => {
  it('aceita senha longa já cadastrada no login, na exclusão e como senha atual', () => {
    expect(
      loginSchema.safeParse({ body: { email: 'ana@petfinder.test', password: longPassword } }).success,
    ).toBe(true);
    expect(deleteUserSchema.safeParse({ body: { password: longPassword } }).success).toBe(true);
    expect(
      changePasswordSchema.safeParse({
        body: { currentPassword: longPassword, newPassword: 'senha-nova' },
      }).success,
    ).toBe(true);
  });

  it('recusa senha nova acima de 72 caracteres', () => {
    expect(
      registerSchema.safeParse({
        body: { name: 'Ana', email: 'ana@petfinder.test', password: longPassword },
      }).success,
    ).toBe(false);
    expect(
      changePasswordSchema.safeParse({
        body: { currentPassword: 'senha-atual', newPassword: longPassword },
      }).success,
    ).toBe(false);
  });
});
