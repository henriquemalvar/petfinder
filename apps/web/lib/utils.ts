import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { PostType } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const POST_TYPE_LABEL: Record<PostType, string> = {
  LOST: "Perdido",
  FOUND: "Encontrado",
  ADOPTION: "Adoção",
};

const PET_TYPE_LABEL: Record<string, string> = {
  DOG: "Cachorro",
  CAT: "Gato",
  BIRD: "Pássaro",
};

export function formatPetType(type: string): string {
  const normalized = type.trim();
  return PET_TYPE_LABEL[normalized.toUpperCase()] ?? normalized;
}

export const POST_TYPE_COLORS: Record<PostType, string> = {
  LOST: "bg-warning text-on-warning border-transparent",
  FOUND: "bg-info text-on-info border-transparent",
  ADOPTION: "bg-tertiary text-on-tertiary border-transparent",
};

export function formatDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return "Agora há pouco";
  if (hours < 24) return `${hours}h atrás`;
  const days = Math.floor(hours / 24);
  return `${days}d atrás`;
}

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ALLOWED_IMAGE_HOSTS = new Set([
  "images.unsplash.com",
  "res.cloudinary.com",
  "lh3.googleusercontent.com",
]);

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function isSafeNextImageSrc(src: string | null | undefined): boolean {
  if (!src) return false;
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    const parsed = new URL(src);
    if (
      parsed.protocol !== "https:" ||
      parsed.port !== "" ||
      parsed.username !== "" ||
      parsed.password !== ""
    ) {
      return false;
    }
    return (
      ALLOWED_IMAGE_HOSTS.has(parsed.hostname) ||
      (!parsed.hostname.startsWith(".") && parsed.hostname.endsWith(".cloudinary.com"))
    );
  } catch {
    return false;
  }
}

/**
 * Garante que um redirect vindo da URL aponte para uma rota interna,
 * evitando open-redirect (ex.: ?redirect=https://evil.com ou //evil.com).
 */
export function safeRedirect(target: string | null | undefined, fallback = "/") {
  if (!target) return fallback;
  const trimmed = target.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (
      parsed.origin !== "http://localhost" ||
      !parsed.pathname.startsWith("/") ||
      parsed.pathname.startsWith("//")
    ) {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function buildQuery(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}
