import { describe, expect, it } from 'vitest';
import { extractCloudinaryPublicId, hasValidImageSignature } from '../UploadService';

describe('extractCloudinaryPublicId', () => {
  it('extrai o public_id quando o host, protocolo, cloudName e pasta conferem', () => {
    expect(
      extractCloudinaryPublicId(
        'https://res.cloudinary.com/meu-cloud/image/upload/v1700000000/petfinder/u1/rex.jpg',
        'meu-cloud',
      ),
    ).toBe('petfinder/u1/rex');
    expect(
      extractCloudinaryPublicId(
        'https://res.cloudinary.com/meu-cloud/image/upload/petfinder/avatar.png',
        'meu-cloud',
      ),
    ).toBe('petfinder/avatar');
  });

  it('rejeita host falsificado, HTTP, cloudName diferente ou path traversal', () => {
    expect(
      extractCloudinaryPublicId(
        'https://evilcloudinary.com/meu-cloud/image/upload/v1/petfinder/u1/rex.jpg',
        'meu-cloud',
      ),
    ).toBeNull();
    expect(
      extractCloudinaryPublicId(
        'http://res.cloudinary.com/meu-cloud/image/upload/v1/petfinder/u1/rex.jpg',
        'meu-cloud',
      ),
    ).toBeNull();
    expect(
      extractCloudinaryPublicId(
        'https://res.cloudinary.com/outro-cloud/image/upload/v1/petfinder/u1/rex.jpg',
        'meu-cloud',
      ),
    ).toBeNull();
    expect(
      extractCloudinaryPublicId(
        'https://res.cloudinary.com/meu-cloud/image/upload/v1/petfinder/u1/%2e%2e/vitima.jpg',
        'meu-cloud',
      ),
    ).toBeNull();
    expect(extractCloudinaryPublicId('https://images.unsplash.com/photo-123', 'meu-cloud')).toBeNull();
  });
});

describe('hasValidImageSignature', () => {
  it('aceita assinaturas válidas de JPEG, PNG, GIF e WebP', () => {
    expect(hasValidImageSignature(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe(true);
    expect(
      hasValidImageSignature(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])),
    ).toBe(true);
    expect(hasValidImageSignature(Buffer.from('GIF89a000000'))).toBe(true);
    expect(hasValidImageSignature(Buffer.from('RIFF1234WEBP'))).toBe(true);
  });

  it('rejeita SVG ou payload arbitrário com MIME falsificado', () => {
    expect(hasValidImageSignature(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBe(false);
    expect(hasValidImageSignature(Buffer.from('short'))).toBe(false);
  });
});
