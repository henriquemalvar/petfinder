import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { proxy } from "@/lib/server-proxy";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const token = (await cookies()).get("token")?.value;
  if (!token) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Corpo multipart inválido." }, { status: 400 });
  }
  return proxy("/api/uploads", {
    method: "POST",
    requireAuth: true,
    formData,
  });
}
