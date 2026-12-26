"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MyAnnouncementCard } from "@/components/pets/MyAnnouncementCard";
import { AccountSecurity } from "@/components/profile/AccountSecurity";
import { clientUpload } from "@/lib/client-api";
import { UploadTooLarge } from "@/lib/image-upload";
import { isSafeNextImageSrc } from "@/lib/utils";
import type { ApiPost, ApiUser, PostsResponse } from "@/lib/types";

interface ProfileClientProps {
  user: ApiUser;
  initialPosts: ApiPost[];
  initialTotal: number;
  initialTotalPages: number;
  pageSize: number;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function ProfileClient({
  user,
  initialPosts,
  initialTotal,
  initialTotalPages,
  pageSize,
}: ProfileClientProps) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [whatsapp, setWhatsapp] = useState(user.whatsapp ?? "");
  const [instagram, setInstagram] = useState(user.instagram ?? "");
  const [contactPreference, setContactPreference] = useState(
    user.contactPreference === "INSTAGRAM" ? "INSTAGRAM" : "WHATSAPP",
  );
  const [avatar, setAvatar] = useState(user.avatar ?? "");
  const [newAvatarUrl, setNewAvatarUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [posts, setPosts] = useState<ApiPost[]>(initialPosts);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [loadingMore, setLoadingMore] = useState(false);
  const pageRef = useRef(1);

  useEffect(() => {
    setTotal(initialTotal);
    setTotalPages(initialTotalPages);

    const loadedPages = pageRef.current;
    if (loadedPages <= 1) {
      setPosts(initialPosts);
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const extraPages = await Promise.all(
          Array.from({ length: loadedPages - 1 }, (_, i) =>
            fetch(
              `/api/posts?userId=${encodeURIComponent(user.id)}&page=${i + 2}&limit=${pageSize}`,
            ).then((res) => (res.ok ? (res.json() as Promise<PostsResponse>) : null)),
          ),
        );
        if (cancelled) return;
        const merged: ApiPost[] = [...initialPosts];
        const seen = new Set(merged.map((p) => p.id));
        for (const chunk of extraPages) {
          for (const item of chunk?.posts ?? []) {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              merged.push(item);
            }
          }
        }
        setPosts(merged);
      } catch {
        if (!cancelled) setPosts(initialPosts);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialPosts, initialTotal, initialTotalPages, pageSize, user.id]);

  async function handleLoadMore() {
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const res = await fetch(
        `/api/posts?userId=${encodeURIComponent(user.id)}&page=${nextPage}&limit=${pageSize}`,
      );
      if (!res.ok) throw new Error();
      const data = (await res.json()) as PostsResponse;
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const incoming = (data.posts ?? []).filter((p) => !seen.has(p.id));
        return [...prev, ...incoming];
      });
      setTotal(data.total ?? total);
      setTotalPages(data.totalPages ?? totalPages);
      pageRef.current = nextPage;
      setPage(nextPage);
    } catch {
      toast.error("Não foi possível carregar mais anúncios.");
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await clientUpload(file);
      setAvatar(url);
      setNewAvatarUrl(url);
      toast.success("Foto enviada! Clique em Salvar alterações para confirmar.");
    } catch (error) {
      toast.error(error instanceof UploadTooLarge ? error.message : "Erro ao enviar foto");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      // whatsapp/instagram são string simples e aceitam "" (permite limpar o
      // campo). avatar tem validação de URL na API, então só vai se houver,
      // senão uma string vazia quebra o update.
      const payload: Record<string, string> = { name, whatsapp, instagram, contactPreference };
      if (newAvatarUrl) payload.avatar = newAvatarUrl;

      const res = await fetch(`/api/users/${encodeURIComponent(user.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error();
      setNewAvatarUrl(null);
      toast.success("Perfil atualizado!");
      router.refresh();
    } catch {
      toast.error("Erro ao salvar perfil");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-container py-10">
      <h1 className="mb-8 text-2xl font-bold">Meu perfil</h1>

      <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
        {/* Sidebar: avatar + form */}
        <div className="space-y-6">
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary text-primary-foreground text-2xl font-bold overflow-hidden">
                {isSafeNextImageSrc(avatar) ? (
                  <Image
                    src={avatar}
                    alt={name}
                    width={96}
                    height={96}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(name)
                )}
              </div>
              <label
                htmlFor="avatar-upload"
                className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow hover:bg-primary/90 transition-colors"
              >
                {uploading ? (
                  <span className="h-3 w-3 animate-spin rounded-full border border-primary-foreground border-t-transparent" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  onChange={handleAvatarChange}
                  disabled={uploading}
                />
              </label>
            </div>
            <div className="text-center">
              <p className="font-semibold">{name}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Nome</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="whatsapp">WhatsApp</Label>
              <Input
                id="whatsapp"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="31999999999"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="instagram">Instagram</Label>
              <Input
                id="instagram"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="@usuario"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contactPreference">Contato preferido</Label>
              <select
                id="contactPreference"
                value={contactPreference}
                onChange={(e) => setContactPreference(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="WHATSAPP">WhatsApp</option>
                <option value="INSTAGRAM">Instagram</option>
              </select>
              <p className="text-xs text-muted-foreground">
                Aparece como botão principal na página do seu anúncio.
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={saving || uploading}>
              {saving ? "Salvando..." : "Salvar alterações"}
            </Button>
          </form>
        </div>

        {/* Posts do usuário */}
        <div>
          <h2 className="mb-4 text-lg font-semibold">
            Meus anúncios
            {total > 0 && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({total})
              </span>
            )}
          </h2>
          {posts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center">
              <p className="text-muted-foreground">
                Você ainda não publicou nenhum anúncio.
              </p>
              <Link
                href="/post"
                className="mt-4 inline-block text-sm font-medium text-primary hover:underline"
              >
                Publicar agora
              </Link>
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {posts.map((post) => (
                  <MyAnnouncementCard key={post.id} post={post} />
                ))}
              </div>
              {page < totalPages && (
                <div className="mt-6 flex justify-center">
                  <Button
                    variant="outline"
                    className="rounded-xl"
                    disabled={loadingMore}
                    onClick={handleLoadMore}
                  >
                    {loadingMore ? "Carregando..." : "Carregar mais anúncios"}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <AccountSecurity userId={user.id} />
    </div>
  );
}
