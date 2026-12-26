"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Share2,
  MapPin,
  CheckCircle2,
  XCircle,
  User,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { ApiComment, ApiPost, PetGender, PetSize } from "@/lib/types";
import { formatDate, formatPetType, isSafeNextImageSrc, POST_TYPE_LABEL } from "@/lib/utils";
import { StatusChip } from "@/components/pets/StatusChip";
import { ContactActions } from "@/components/pets/ContactActions";
import { EditAnnouncementDialog } from "@/components/pets/EditAnnouncementDialog";
import { MapWrapper } from "@/components/map/MapWrapper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const GENDER_LABEL: Record<PetGender, string> = {
  MALE: "Macho",
  FEMALE: "Fêmea",
};

const SIZE_LABEL: Record<PetSize, string> = {
  SMALL: "Porte pequeno",
  MEDIUM: "Porte médio",
  LARGE: "Porte grande",
};

interface PetDetailClientProps {
  post: ApiPost;
  initialComments: ApiComment[];
  currentUserId?: string | null;
}

export function PetDetailClient({
  post,
  initialComments,
  currentUserId = null,
}: PetDetailClientProps) {
  const router = useRouter();
  const [comments, setComments] = useState(initialComments);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const image = isSafeNextImageSrc(post.pet.image)
    ? post.pet.image!
    : "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=800&h=600&fit=crop";
  const inactive = post.status !== "ACTIVE";
  const isResolved = post.status === "RESOLVED";
  const isOwner = Boolean(currentUserId && currentUserId === post.user.id);
  const resolvedBanner = isResolved
    ? "Este caso foi resolvido. O anúncio não está mais ativo."
    : "Este anúncio foi encerrado e não está mais ativo.";
  const hasCoords = post.pet.latitude != null && post.pet.longitude != null;

  async function handleStatusToggle() {
    const nextStatus = inactive ? "ACTIVE" : "RESOLVED";
    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(post.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error();
      toast.success(nextStatus === "RESOLVED" ? "Anúncio marcado como resolvido!" : "Anúncio reaberto!");
      router.refresh();
    } catch {
      toast.error("Não foi possível atualizar o status do anúncio.");
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleComment(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(post.id)}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim() }),
      });
      if (!res.ok) {
        if (res.status === 401) {
          toast.error("Faça login para comentar.");
          return;
        }
        const body = await res.json().catch(() => ({}));
        toast.error(body.error || "Não foi possível publicar o comentário.");
        return;
      }
      const comment = await res.json();
      setComments((prev) => [comment, ...prev]);
      setText("");
      toast.success("Comentário publicado!");
    } catch {
      toast.error("Erro de conexão ao publicar comentário.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteComment(commentId: string) {
    setDeletingCommentId(commentId);
    try {
      const res = await fetch(
        `/api/posts/${encodeURIComponent(post.id)}/comments/${encodeURIComponent(commentId)}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        toast.error(body.error || "Não foi possível excluir o comentário.");
        return;
      }
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      toast.success("Comentário removido.");
    } catch {
      toast.error("Erro de conexão ao excluir comentário.");
    } finally {
      setDeletingCommentId(null);
    }
  }

  async function handleShare() {
    const url = window.location.href;
    const shareTitle = `${post.pet.name}: ${POST_TYPE_LABEL[post.type]} | PetFinder`;

    try {
      if (typeof navigator.share === "function") {
        await navigator.share({
          title: shareTitle,
          text: post.title,
          url,
        });
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    }

    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado!");
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
  }

  return (
    <div className="page-container py-8">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="relative aspect-square overflow-hidden rounded-2xl">
          <Image
            src={image}
            alt={post.pet.name}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
            priority
          />
        </div>

        <div>
          {inactive && (
            <div
              className={
                isResolved
                  ? "mb-4 flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success"
                  : "mb-4 flex items-center gap-2 rounded-xl border border-border bg-muted px-4 py-3 text-sm font-medium text-muted-foreground"
              }
            >
              {isResolved ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0" />
              )}
              {resolvedBanner}
            </div>
          )}
          <StatusChip type={post.type} pulse={!inactive && post.type === "LOST"} />
          <h1 className="mt-4 text-3xl font-bold md:text-4xl">{post.pet.name}</h1>
          <p className="mt-2 text-muted-foreground">
            {formatPetType(post.pet.type)} · {post.pet.breed} · {post.pet.age} · {POST_TYPE_LABEL[post.type]}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span>Publicado em {formatDate(post.createdAt)}</span>
            {post.user?.name && (
              <span className="inline-flex items-center gap-1">
                · <User className="h-3.5 w-3.5" /> {post.user.name}
              </span>
            )}
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            <span className="inline-flex items-center rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
              {GENDER_LABEL[post.pet.gender]}
            </span>
            <span className="inline-flex items-center rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
              {SIZE_LABEL[post.pet.size]}
            </span>
            {post.pet.vaccinated && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success/20 px-3 py-1 text-xs font-medium text-success">
                <CheckCircle2 className="h-3 w-3" /> Vacinado
              </span>
            )}
            {post.pet.castrated && (
              <span className="inline-flex items-center gap-1 rounded-full bg-info/20 px-3 py-1 text-xs font-medium text-info">
                <CheckCircle2 className="h-3 w-3" /> Castrado
              </span>
            )}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            {!inactive && (
              <ContactActions
                whatsapp={post.user.whatsapp}
                instagram={post.user.instagram}
                contactPreference={post.user.contactPreference}
              />
            )}
            <Button variant="outline" className="rounded-xl" onClick={handleShare}>
              <Share2 className="mr-2 h-4 w-4" />
              Compartilhar
            </Button>
          </div>

          {isOwner && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={() => setEditOpen(true)}
              >
                <Pencil className="mr-1.5 h-4 w-4" />
                Editar anúncio
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl"
                disabled={updatingStatus}
                onClick={handleStatusToggle}
              >
                {inactive ? (
                  <>
                    <RotateCcw className="mr-1.5 h-4 w-4" />
                    Reabrir anúncio
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-1.5 h-4 w-4" />
                    Marcar como resolvido
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </div>

      <section className="mt-12">
        <h2 className="text-xl font-bold">Sobre {post.pet.name}</h2>
        <p className="mt-4 leading-relaxed text-muted-foreground">{post.content}</p>
      </section>

      {(hasCoords || post.pet.location) && (
        <section className="mt-12">
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
            <MapPin className="h-5 w-5 text-primary" />
            Última localização vista
          </h2>
          {post.pet.location && (
            <p className="mb-4 text-sm text-muted-foreground">{post.pet.location}</p>
          )}
          {hasCoords && (
            <div className="h-64 overflow-hidden rounded-2xl md:h-80">
              <MapWrapper posts={[post]} />
            </div>
          )}
        </section>
      )}

      <section className="mt-12">
        <h2 className="text-xl font-bold">Avistamentos da comunidade ({comments.length})</h2>
        {!inactive && (
          <form onSubmit={handleComment} className="mt-4 flex gap-2">
            <Input
              placeholder="Reporte um avistamento..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="rounded-xl"
            />
            <Button type="submit" disabled={submitting} className="rounded-xl shrink-0">
              Enviar
            </Button>
          </form>
        )}
        <div className="mt-6 space-y-4">
          {comments.map((comment) => {
            const canDelete = Boolean(
              currentUserId && (comment.user.id === currentUserId || isOwner),
            );
            return (
              <article key={comment.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm">{comment.user.name}</p>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(comment.createdAt)}
                    </span>
                  </div>
                  {canDelete && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      aria-label="Excluir comentário"
                      disabled={deletingCommentId === comment.id}
                      onClick={() => void handleDeleteComment(comment.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{comment.text}</p>
              </article>
            );
          })}
          {comments.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhum avistamento ainda. Seja o primeiro!</p>
          )}
        </div>
      </section>

      <div className="mt-8">
        <Button asChild variant="outline" className="rounded-xl">
          <Link href="/find-pets">← Voltar para lista</Link>
        </Button>
      </div>

      {isOwner && editOpen && (
        <EditAnnouncementDialog post={post} open onOpenChange={setEditOpen} />
      )}
    </div>
  );
}
