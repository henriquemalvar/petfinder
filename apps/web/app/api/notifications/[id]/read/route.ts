import { NextResponse } from "next/server";
import { invalidIdResponse, proxy } from "@/lib/server-proxy";
import { isValidUuid } from "@/lib/utils";

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const { id } = await params;
  if (!isValidUuid(id)) return invalidIdResponse();
  return proxy(`/api/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
    requireAuth: true,
  });
}
