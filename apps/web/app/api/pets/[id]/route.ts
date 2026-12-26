import { NextRequest, NextResponse } from "next/server";
import { invalidIdResponse, parseJsonBody, proxy } from "@/lib/server-proxy";
import { isValidUuid } from "@/lib/utils";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await params;
  if (!isValidUuid(id)) return invalidIdResponse();
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;
  return proxy(`/api/pets/${encodeURIComponent(id)}`, {
    method: "PUT",
    requireAuth: true,
    body: parsed.data,
  });
}
