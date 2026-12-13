import { afterEach, describe, expect, it } from 'vitest';
import { demoCredentials } from '../demo-account';

afterEach(() => {
  delete process.env.DEMO_USER_EMAIL;
  delete process.env.DEMO_USER_PASSWORD;
  delete process.env.NEXT_PUBLIC_DEMO_EMAIL;
  delete process.env.NEXT_PUBLIC_DEMO_PASSWORD;
});

describe('demoCredentials', () => {
  it('devolve as credenciais quando e-mail e senha estão definidos', () => {
    expect(demoCredentials(' demo@petfinder.example ', 'senha-demo')).toEqual({
      email: 'demo@petfinder.example',
      password: 'senha-demo',
    });
  });

  it('esconde a demo quando falta e-mail ou senha', () => {
    expect(demoCredentials(undefined, 'senha-demo')).toBeNull();
    expect(demoCredentials('demo@petfinder.example', undefined)).toBeNull();
    expect(demoCredentials('  ', 'senha-demo')).toBeNull();
  });

  it('prioriza variáveis server-only DEMO_USER_* sobre NEXT_PUBLIC_DEMO_*', () => {
    process.env.NEXT_PUBLIC_DEMO_EMAIL = 'public@petfinder.example';
    process.env.NEXT_PUBLIC_DEMO_PASSWORD = 'public-password';
    process.env.DEMO_USER_EMAIL = 'server@petfinder.example';
    process.env.DEMO_USER_PASSWORD = 'server-password';

    expect(demoCredentials()).toEqual({
      email: 'server@petfinder.example',
      password: 'server-password',
    });
  });
});
