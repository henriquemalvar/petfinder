import { NextRequest, NextResponse } from "next/server";
import { invalidIdResponse, proxy } from "@/lib/server-proxy";
import { isValidUuid } from "@/lib/utils";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ postId: string; commentId: string }> },
): Promise<NextResponse> {
  const { postId, commentId } = await params;
  if (!isValidUuid(postId) || !isValidUuid(commentId)) return invalidIdResponse();
  return proxy(
    `/api/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
    {
      method: "DELETE",
      requireAuth: true,
      emptyOn: [200],
    },
  );
}
