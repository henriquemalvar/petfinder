import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clientIpHeaders, proxyAndStartSession, visitorIp } from '../server-auth-proxy';

function requestWith(headers: Record<string, string>, body?: unknown): NextRequest {
  return new NextRequest('http://localhost/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

afterEach(() => {
  delete process.env.AUTH_PROXY_SECRET;
  vi.restoreAllMocks();
});

describe('visitorIp', () => {
  it('usa o IP que a Vercel grava em x-vercel-forwarded-for', () => {
    expect(visitorIp(requestWith({ 'x-vercel-forwarded-for': '200.1.1.1' }))).toBe('200.1.1.1');
  });

  it('ignora x-forwarded-for e x-real-ip, que o visitante pode forjar fora da Vercel', () => {
    expect(
      visitorIp(requestWith({ 'x-forwarded-for': '1.2.3.4', 'x-real-ip': '5.6.7.8' })),
    ).toBeUndefined();
  });

  it('devolve undefined sem nenhum cabeçalho de IP', () => {
    expect(visitorIp(requestWith({}))).toBeUndefined();
  });
});

describe('clientIpHeaders', () => {
  it('repassa o IP e o segredo quando o segredo está configurado', () => {
    process.env.AUTH_PROXY_SECRET = 'segredo';

    expect(clientIpHeaders(requestWith({ 'x-vercel-forwarded-for': '200.1.1.1' }))).toEqual({
      'x-client-ip': '200.1.1.1',
      'x-proxy-secret': 'segredo',
    });
  });

  it('não repassa nada sem segredo configurado', () => {
    expect(clientIpHeaders(requestWith({ 'x-vercel-forwarded-for': '200.1.1.1' }))).toEqual({});
  });

  it('não repassa nada quando não sabe o IP do visitante', () => {
    process.env.AUTH_PROXY_SECRET = 'segredo';

    expect(clientIpHeaders(requestWith({}))).toEqual({});
  });
});

describe('proxyAndStartSession', () => {
  it('grava o JWT no cookie httpOnly e remove o token do JSON retornado ao navegador', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          user: { id: 'u1', name: 'Ana', email: 'ana@test.com' },
          token: 'jwt-super-secreto',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const res = await proxyAndStartSession(
      requestWith({}, { email: 'ana@test.com', password: 'secret' }),
      '/api/auth/login',
    );

    expect(res.status).toBe(200);
    expect(res.cookies.get('token')?.value).toBe('jwt-super-secreto');
    expect(res.cookies.get('token')?.httpOnly).toBe(true);
    const body = await res.json();
    expect(body).toEqual({ user: { id: 'u1', name: 'Ana', email: 'ana@test.com' } });
    expect(body).not.toHaveProperty('token');
  });
});
