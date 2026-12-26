import { NextRequest, NextResponse } from "next/server";
import { demoCredentials } from "@/lib/demo-account";
import { clientIpHeaders } from "@/lib/server-auth-proxy";
import { startSession } from "@/lib/server-session";
import { API_URL } from "@/lib/utils";

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ enabled: Boolean(demoCredentials()) });
}

function isSameOriginPost(request: NextRequest): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) {
    return false;
  }
  return request.headers.get("x-requested-with") === "fetch" || secFetchSite === "same-origin";
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!isSameOriginPost(request)) {
    return NextResponse.json({ error: "Origem não autorizada." }, { status: 403 });
  }

  const creds = demoCredentials();
  if (!creds) {
    return NextResponse.json({ error: "Conta demo não configurada." }, { status: 404 });
  }

  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...clientIpHeaders(request) },
    body: JSON.stringify(creds),
  });
  const data = await res.json().catch(() => ({ error: "Resposta inválida do servidor." }));

  if (!res.ok) {
    return NextResponse.json(data, { status: res.status });
  }

  const { token, ...publicData } = data as { token?: string; [key: string]: unknown };
  if (!token) {
    return NextResponse.json({ error: "Sessão inválida recebida do servidor." }, { status: 502 });
  }

  return startSession(NextResponse.json(publicData), token);
}
