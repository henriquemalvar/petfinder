import { redirect } from "next/navigation";
import { getAuthUser, apiFetch } from "@/lib/api-client";
import { ProfileClient } from "./ProfileClient";
import type { PostsResponse } from "@/lib/types";

const PROFILE_PAGE_SIZE = 12;

export default async function ProfilePage() {
  const user = await getAuthUser();
  if (!user) redirect("/login?redirect=/profile");

  const { posts, total, totalPages } = await apiFetch<PostsResponse>(
    `/api/posts?userId=${encodeURIComponent(user.id)}&page=1&limit=${PROFILE_PAGE_SIZE}`,
  ).catch(() => ({
    posts: [],
    total: 0,
    page: 1,
    limit: PROFILE_PAGE_SIZE,
    totalPages: 0,
  }));

  return (
    <ProfileClient
      user={user}
      initialPosts={posts}
      initialTotal={total}
      initialTotalPages={totalPages}
      pageSize={PROFILE_PAGE_SIZE}
    />
  );
}
