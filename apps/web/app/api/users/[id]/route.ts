import { NextRequest, NextResponse } from "next/server";
import { forward, proxy, toNextResponse, Unauthorized } from "@/lib/server-proxy";
import { endSession } from "@/lib/server-session";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await params;
  return proxy(`/api/users/${encodeURIComponent(id)}`, {
    method: "PUT",
    requireAuth: true,
    body: await request.json(),
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await params;
  const body = await request.json().catch(() => ({}));

  try {
    const res = await forward(`/api/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
      requireAuth: true,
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
