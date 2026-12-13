import { cache } from "react";
import { cookies } from "next/headers";
import { API_URL, buildQuery, isValidUuid } from "./utils";
import type {
  ApiComment,
  ApiPost,
  ApiUser,
  PostFilters,
  PostsResponse,
} from "./types";

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function getToken() {
  const cookieStore = await cookies();
  return cookieStore.get("token")?.value;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getToken();
  const headers: HeadersInit = {
    ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...options.headers,
  };

  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(body.error || "Erro na requisição", res.status);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export async function getPosts(filters: PostFilters = {}) {
  return apiFetch<PostsResponse>(
    `/api/posts${buildQuery(filters as Record<string, string | number | undefined>)}`,
  );
}

export async function getPost(id: string) {
  return apiFetch<ApiPost>(`/api/posts/${encodeURIComponent(id)}`);
}

export async function getComments(postId: string) {
  return apiFetch<ApiComment[]>(`/api/posts/${encodeURIComponent(postId)}/comments`);
}

export const getAuthUser = cache(async (): Promise<ApiUser | null> => {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf-8"),
    ) as { id?: string };
    if (!payload.id || !isValidUuid(payload.id)) return null;
    return await apiFetch<ApiUser>(`/api/users/${encodeURIComponent(payload.id)}`);
  } catch {
    return null;
  }
});

export { ApiError };
