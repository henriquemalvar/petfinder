import { Phone, Instagram } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ContactActionsProps {
  whatsapp?: string | null;
  instagram?: string | null;
  contactPreference?: string | null;
}

export function normalizeWhatsappUrl(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 8) return null;
  const normalized =
    (digits.length === 10 || digits.length === 11) && !digits.startsWith("55")
      ? `55${digits}`
      : digits;
  return `https://wa.me/${normalized}`;
}

export function normalizeInstagramUrl(handle: string): string | null {
  const cleaned = handle
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/\/.*$/, "");
  if (!cleaned) return null;
  return `https://instagram.com/${encodeURIComponent(cleaned)}`;
}

/**
 * Renderiza o(s) botão(ões) de contato do dono do anúncio, respeitando a
 * preferência (WHATSAPP/INSTAGRAM). O canal preferido vira o CTA primário
 * ("Contatar dono"); se o outro canal também estiver preenchido, aparece como
 * ação secundária. Se a preferência aponta para um canal sem dado, cai para o
 * que existir. Sem nenhum contato, não renderiza nada.
 */
export function ContactActions({ whatsapp, instagram, contactPreference }: ContactActionsProps) {
  const waHref = whatsapp ? normalizeWhatsappUrl(whatsapp) : null;
  const igHref = instagram ? normalizeInstagramUrl(instagram) : null;
  if (!waHref && !igHref) return null;

  const preferInstagram = contactPreference === "INSTAGRAM" && Boolean(igHref);
  const order: ("whatsapp" | "instagram")[] = preferInstagram
    ? ["instagram", ...(waHref ? (["whatsapp"] as const) : [])]
    : [
        ...(waHref ? (["whatsapp"] as const) : []),
        ...(igHref ? (["instagram"] as const) : []),
      ];

  return (
    <>
      {order.map((channel, index) => {
        const primary = index === 0;
        const variant = primary ? "default" : "outline";
        if (channel === "whatsapp") {
          return (
            <Button key="whatsapp" asChild variant={variant} className="rounded-xl">
              <a href={waHref!} target="_blank" rel="noopener noreferrer">
                <Phone className="mr-2 h-4 w-4" />
                {primary ? "Contatar dono" : "WhatsApp"}
              </a>
            </Button>
          );
        }
        return (
          <Button key="instagram" asChild variant={variant} className="rounded-xl">
            <a href={igHref!} target="_blank" rel="noopener noreferrer">
              <Instagram className="mr-2 h-4 w-4" />
              {primary ? "Contatar dono" : "Instagram"}
            </a>
          </Button>
        );
      })}
    </>
  );
}
