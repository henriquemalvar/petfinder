import { NextRequest, NextResponse } from "next/server";
import { parseJsonBody, proxy } from "@/lib/server-proxy";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;
  return proxy("/api/users/change-password", {
    method: "POST",
    requireAuth: true,
    request,
    body: parsed.data,
    emptyOn: [200],
    fallbackError: "Erro ao trocar a senha",
  });
}
