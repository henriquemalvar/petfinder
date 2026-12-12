import { NextRequest, NextResponse } from "next/server";
import { proxy } from "@/lib/server-proxy";

const ALLOWED_PARAMS = [
  "page",
  "limit",
  "status",
  "type",
  "search",
  "location",
  "petType",
  "petGender",
  "petSize",
  "userId",
] as const;

export async function GET(request: NextRequest): Promise<NextResponse> {
  const qs = new URLSearchParams();
  for (const key of ALLOWED_PARAMS) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) qs.set(key, value);
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return proxy(`/api/posts${suffix}`, {
    method: "GET",
    cache: "no-store",
    fallbackError: "Erro ao buscar anúncios",
  });
}
