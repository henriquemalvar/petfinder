import { v2 as cloudinary } from 'cloudinary';
import { StatusCodes } from 'http-status-codes';
import multer from 'multer';
import { AppError } from '../errors/AppError';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

export const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

// Guarda o arquivo em memória; o envio ao Cloudinary é feito no UploadService.
// Antes usávamos multer-storage-cloudinary, que prendia o cloudinary v1
// (vulnerável) e ainda causava upload duplicado.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      cb(new AppError('Formato de imagem inválido. Envie JPG, PNG, WebP ou GIF.', StatusCodes.BAD_REQUEST));
      return;
    }
    cb(null, true);
  },
});

export { cloudinary };
