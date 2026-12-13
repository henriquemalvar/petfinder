import { NextRequest, NextResponse } from "next/server";
import { invalidIdResponse, parseJsonBody, proxy } from "@/lib/server-proxy";
import { isValidUuid } from "@/lib/utils";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
): Promise<NextResponse> {
  const { postId } = await params;
  if (!isValidUuid(postId)) return invalidIdResponse();
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;
  return proxy(`/api/posts/${encodeURIComponent(postId)}`, {
    method: "PATCH",
    requireAuth: true,
    body: parsed.data,
  });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
): Promise<NextResponse> {
  const { postId } = await params;
  if (!isValidUuid(postId)) return invalidIdResponse();
  return proxy(`/api/posts/${encodeURIComponent(postId)}`, {
    method: "DELETE",
    requireAuth: true,
    emptyOn: [200],
  });
}
