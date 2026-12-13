import { UploadApiResponse } from 'cloudinary';
import { cloudinary } from '../config/cloudinary';

export function extractCloudinaryPublicId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith('cloudinary.com')) return null;
    const match = parsed.pathname.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[^./]+)?$/);
    if (!match) return null;
    const publicId = match[1];
    if (!publicId.startsWith('petfinder/')) return null;
    return publicId;
  } catch {
    return null;
  }
}

export class UploadService {
  async uploadImage(file: Express.Multer.File): Promise<string | null> {
    try {
      const result = await new Promise<UploadApiResponse>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'petfinder',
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

  async deleteImageByUrl(url?: string | null): Promise<void> {
    if (!url) return;
    const publicId = extractCloudinaryPublicId(url);
    if (!publicId) return;
    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    } catch (error) {
      console.error(`Erro ao remover imagem ${publicId} do Cloudinary:`, error);
    }
  }
}
