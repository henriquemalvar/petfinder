import { NextRequest, NextResponse } from "next/server";
import { proxy } from "@/lib/server-proxy";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
): Promise<NextResponse> {
  const { postId } = await params;
  return proxy(`/api/posts/${encodeURIComponent(postId)}`, {
    method: "PATCH",
    requireAuth: true,
    body: await request.json(),
  });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
): Promise<NextResponse> {
  const { postId } = await params;
  return proxy(`/api/posts/${encodeURIComponent(postId)}`, {
    method: "DELETE",
    requireAuth: true,
    emptyOn: [200],
  });
}
