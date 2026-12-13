import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { API_URL } from "@/lib/utils";
import { clientIpHeaders } from "@/lib/server-auth-proxy";

type ProxyInit = {
  method?: string;
  body?: unknown;
  formData?: FormData;
  requireAuth?: boolean;
  cache?: RequestCache;
  request?: NextRequest;
};

type ProxyOptions = ProxyInit & {
  emptyOn?: number[];
  fallbackError?: string;
};

export class Unauthorized extends Error {}

export async function parseJsonBody(
  request: NextRequest,
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  try {
    return { ok: true, data: await request.json() };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Corpo da requisição inválido." }, { status: 400 }),
    };
  }
}

export function invalidIdResponse(): NextResponse {
  return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
}

export async function forward(path: string, init: ProxyInit = {}): Promise<Response> {
  const { method = "GET", body, formData, requireAuth = false, cache, request } = init;
  const token = (await cookies()).get("token")?.value;

  if (requireAuth && !token) {
    throw new Unauthorized();
  }

  const headers: Record<string, string> = {
    ...(request ? clientIpHeaders(request) : {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  return fetch(`${API_URL}${path}`, {
    method,
    headers,
    ...(body !== undefined && { body: JSON.stringify(body) }),
    ...(formData && { body: formData }),
    ...(cache && { cache }),
  });
}

export async function toNextResponse(
  res: Response,
  { emptyOn = [], fallbackError }: Pick<ProxyOptions, "emptyOn" | "fallbackError"> = {},
): Promise<NextResponse> {
  if (res.status === 204 || emptyOn.includes(res.status)) {
    return new NextResponse(null, { status: 204 });
  }

  const data = await res
    .json()
    .catch(() => (fallbackError ? { error: fallbackError } : {}));

  return NextResponse.json(data, { status: res.status });
}

export async function proxy(path: string, options: ProxyOptions = {}): Promise<NextResponse> {
  const { emptyOn, fallbackError, ...init } = options;

  try {
    const res = await forward(path, init);
    return await toNextResponse(res, { emptyOn, fallbackError });
  } catch (error) {
    if (error instanceof Unauthorized) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    throw error;
  }
}
