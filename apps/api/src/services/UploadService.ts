import { UploadApiResponse } from 'cloudinary';
import { StatusCodes } from 'http-status-codes';
import { cloudinary } from '../config/cloudinary';
import { AppError } from '../errors/AppError';

export function hasValidImageSignature(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  const isGif =
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  return isJpeg || isPng || isGif || isWebp;
}

export function extractCloudinaryPublicId(
  url: string,
  cloudName = process.env.CLOUDINARY_CLOUD_NAME,
): string | null {
  if (!cloudName) return null;
  if (/(?:\.\.|%2e|%2f|%5c)/i.test(url)) return null;
  try {
    const parsed = new URL(url);
    if (
      parsed.protocol !== 'https:' ||
      parsed.hostname !== 'res.cloudinary.com' ||
      parsed.port !== '' ||
      parsed.username !== '' ||
      parsed.password !== ''
    ) {
      return null;
    }
    const prefix = `/${cloudName}/image/upload/`;
    if (!parsed.pathname.startsWith(prefix)) return null;
    const rest = parsed.pathname.slice(prefix.length).replace(/^v\d+\//, '');
    const publicId = rest.replace(/\.[^./]+$/, '');
    if (!/^petfinder\/[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)?$/.test(publicId)) {
      return null;
    }
    return publicId;
  } catch {
    return null;
  }
}

export class UploadService {
  async uploadImage(file: Express.Multer.File, userId?: string): Promise<string | null> {
    if (!hasValidImageSignature(file.buffer)) {
      throw new AppError(
        'Conteúdo de imagem inválido. Envie JPG, PNG, WebP ou GIF.',
        StatusCodes.BAD_REQUEST,
      );
    }

    const folder = userId ? `petfinder/${userId}` : 'petfinder';

    try {
      const result = await new Promise<UploadApiResponse>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder,
            resource_type: 'image',
            allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
            transformation: [{ width: 1000, height: 1000, crop: 'limit' }]
          },
          (error, uploaded) => {
            if (error || !uploaded) {
              reject(error ?? new Error('Upload sem resposta do Cloudinary'));
              return;
            }
            resolve(uploaded);
          }
        );
        stream.end(file.buffer);
      });

      return result.secure_url;
    } catch (error) {
      console.error('Erro durante o processo de upload:', error);
      return null;
    }
  }

  async deleteOwnedImageByUrl(url: string | null | undefined, ownerId: string): Promise<void> {
    if (!url || !ownerId) return;
    const publicId = extractCloudinaryPublicId(url);
    if (!publicId || !publicId.startsWith(`petfinder/${ownerId}/`)) return;
    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    } catch (error) {
      console.error(`Erro ao remover imagem ${publicId} do Cloudinary:`, error);
    }
  }
}
