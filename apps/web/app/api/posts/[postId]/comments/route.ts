import { NextRequest, NextResponse } from "next/server";
import { invalidIdResponse, parseJsonBody, proxy } from "@/lib/server-proxy";
import { isValidUuid } from "@/lib/utils";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ postId: string }> },
): Promise<NextResponse> {
  const { postId } = await params;
  if (!isValidUuid(postId)) return invalidIdResponse();
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;
  return proxy(`/api/posts/${encodeURIComponent(postId)}/comments`, {
    method: "POST",
    requireAuth: true,
    body: parsed.data,
  });
}
