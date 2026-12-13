import { z } from 'zod';

const ALLOWED_IMAGE_HOSTS = new Set([
  'images.unsplash.com',
  'res.cloudinary.com',
  'lh3.googleusercontent.com',
]);

export function isAllowedImageUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (
      parsed.protocol !== 'https:' ||
      parsed.port !== '' ||
      parsed.username !== '' ||
      parsed.password !== ''
    ) {
      return false;
    }
    return (
      ALLOWED_IMAGE_HOSTS.has(parsed.hostname) ||
      (!parsed.hostname.startsWith('.') && parsed.hostname.endsWith('.cloudinary.com'))
    );
  } catch {
    return false;
  }
}

export const safeImageUrlSchema = z
  .string()
  .trim()
  .url('URL inválida')
  .max(2048, 'URL muito longa')
  .refine(isAllowedImageUrl, 'Host de imagem não permitido');
