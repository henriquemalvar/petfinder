import { NextRequest, NextResponse } from "next/server";
import { parseJsonBody, proxy } from "@/lib/server-proxy";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) return parsed.response;
  return proxy("/api/announcements", {
    method: "POST",
    requireAuth: true,
    body: parsed.data,
  });
}
