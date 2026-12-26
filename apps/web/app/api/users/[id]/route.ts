import { NextRequest, NextResponse } from "next/server";
import {
  forward,
  invalidIdResponse,
  parseJsonBody,
  proxy,
  toNextResponse,
  Unauthorized,
} from "@/lib/server-proxy";
import { endSession } from "@/lib/server-session";
import { isValidUuid } from "@/lib/utils";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await params;
  if (!isValidUuid(id)) return invalidIdResponse();
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;
  return proxy(`/api/users/${encodeURIComponent(id)}`, {
    method: "PUT",
    requireAuth: true,
    request,
    body: parsed.data,
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await params;
  if (!isValidUuid(id)) return invalidIdResponse();
  const body = await request.json().catch(() => ({}));

  try {
    const res = await forward(`/api/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
      requireAuth: true,
      request,
      body,
    });

    if (!res.ok) {
      return toNextResponse(res, { fallbackError: "Erro ao excluir a conta" });
    }

    return endSession(new NextResponse(null, { status: 204 }));
  } catch (error) {
    if (error instanceof Unauthorized) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    throw error;
  }
}
