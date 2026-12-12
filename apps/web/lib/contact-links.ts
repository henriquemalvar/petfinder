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
