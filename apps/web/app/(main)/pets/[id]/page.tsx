import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApiError, getAuthUser, getComments, getPost } from "@/lib/api-client";
import { POST_TYPE_LABEL } from "@/lib/utils";
import { PetDetailClient } from "./PetDetailClient";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;

  try {
    const post = await getPost(id);
    const typeLabel = POST_TYPE_LABEL[post.type];
    const locationPart = post.pet.location ? ` em ${post.pet.location}` : "";
    const title = `${post.pet.name} (${typeLabel})${locationPart} | PetFinder`;
    const description = (post.content || post.pet.description || "").slice(0, 160);

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "article",
        ...(post.pet.image && {
          images: [{ url: post.pet.image, alt: post.pet.name }],
        }),
      },
      twitter: {
        card: post.pet.image ? "summary_large_image" : "summary",
        title,
        description,
        ...(post.pet.image && { images: [post.pet.image] }),
      },
    };
  } catch {
    return {
      title: "Anúncio | PetFinder",
    };
  }
}

export default async function PetDetailPage({ params }: PageProps) {
  const { id } = await params;

  try {
    const [post, comments, authUser] = await Promise.all([
      getPost(id),
      getComments(id).catch(() => []),
      getAuthUser().catch(() => null),
    ]);
    return (
      <PetDetailClient
        post={post}
        initialComments={comments}
        currentUserId={authUser?.id ?? null}
      />
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }
    throw error;
  }
}
