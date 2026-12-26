import type { MetadataRoute } from "next";
import { getPosts } from "@/lib/api-client";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://petfinder-web-kappa.vercel.app";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/find-pets`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE_URL}/map`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${SITE_URL}/privacidade`, changeFrequency: "monthly", priority: 0.3 },
  ];

  try {
    const { posts } = await getPosts({ status: "ACTIVE", limit: 100 });
    const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
      url: `${SITE_URL}/pets/${post.id}`,
      lastModified: new Date(post.createdAt),
      changeFrequency: "daily",
      priority: 0.8,
    }));
    return [...staticRoutes, ...postRoutes];
  } catch {
    return staticRoutes;
  }
}
