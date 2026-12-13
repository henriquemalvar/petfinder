import { NextRequest, NextResponse } from "next/server";
import { demoCredentials } from "@/lib/demo-account";
import { clientIpHeaders } from "@/lib/server-auth-proxy";
import { startSession } from "@/lib/server-session";
import { API_URL } from "@/lib/utils";

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({ enabled: Boolean(demoCredentials()) });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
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
