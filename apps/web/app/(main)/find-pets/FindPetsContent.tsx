"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ApiPost, PostType } from "@/lib/types";
import { buildQuery } from "@/lib/utils";
import { PetCard } from "@/components/pets/PetCard";
import { SearchFilterBar } from "@/components/pets/SearchFilterBar";
import { Button } from "@/components/ui/button";

const VALID_TYPES = new Set<PostType>(["LOST", "FOUND", "ADOPTION"]);

function parseTypeParam(raw: string | null): PostType | "ALL" {
  return raw && VALID_TYPES.has(raw as PostType) ? (raw as PostType) : "ALL";
}

function parsePageParam(raw: string | null): number {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

export default function FindPetsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [posts, setPosts] = useState<ApiPost[]>([]);
  const [activeFilter, setActiveFilter] = useState<PostType | "ALL">(() =>
    parseTypeParam(searchParams.get("type")),
  );
  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [page, setPage] = useState(() => parsePageParam(searchParams.get("page")));
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isFirstMount = useRef(true);

  const handleFilterChange = (next: PostType | "ALL") => {
    setActiveFilter(next);
    setPage(1);
  };

  const handleSearchChange = (next: string) => {
    setSearch(next);
    setPage(1);
  };

  const fetchPosts = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const params: Record<string, string | number | undefined> = {
          page,
          limit: 9,
          status: "ACTIVE",
          search: search.trim() || undefined,
          type: activeFilter === "ALL" ? undefined : activeFilter,
        };
        const res = await fetch(`/api/posts${buildQuery(params)}`, { signal });
        if (!res.ok) {
          throw new Error("Não foi possível carregar os anúncios agora.");
        }
        const data = await res.json();
        setPosts(data.posts ?? []);
        setTotalPages(data.totalPages ?? 1);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setPosts([]);
        setError("Não foi possível carregar os pets no momento. Tente novamente.");
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [activeFilter, page, search],
  );

  useEffect(() => {
    const controller = new AbortController();
    const delay = isFirstMount.current ? 0 : 250;
    isFirstMount.current = false;

    const timer = setTimeout(() => {
      void fetchPosts(controller.signal);
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchPosts]);

  useEffect(() => {
    const nextQs = buildQuery({
      type: activeFilter === "ALL" ? undefined : activeFilter,
      search: search.trim() || undefined,
      page: page > 1 ? page : undefined,
    });
    router.replace(`/find-pets${nextQs}`, { scroll: false });
  }, [activeFilter, search, page, router]);

  return (
    <div className="page-container py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Pets disponíveis perto de você</h1>
        <p className="mt-2 text-muted-foreground">Explore alertas de perdidos, achados e adoções.</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className="space-y-4">
          <SearchFilterBar
            active={activeFilter}
            onChange={handleFilterChange}
            search={search}
            onSearchChange={handleSearchChange}
          />
        </aside>

        <div>
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-dashed border-destructive/40 p-12 text-center space-y-4">
              <p className="text-muted-foreground">{error}</p>
              <Button variant="outline" onClick={() => void fetchPosts()}>
                Tentar novamente
              </Button>
            </div>
          ) : posts.length > 0 ? (
            <>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {posts.map((post) => (
                  <PetCard key={post.id} post={post} />
                ))}
              </div>
              {totalPages > 1 && (
                <div className="mt-8 flex justify-center gap-2">
                  <Button
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Anterior
                  </Button>
                  <span className="flex items-center px-4 text-sm text-muted-foreground">
                    {page} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Próxima
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center">
              <p className="text-muted-foreground">Nenhum pet encontrado com esses filtros.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
