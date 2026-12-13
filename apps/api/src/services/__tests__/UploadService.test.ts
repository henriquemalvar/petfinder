import { describe, expect, it } from 'vitest';
import { extractCloudinaryPublicId } from '../UploadService';

describe('extractCloudinaryPublicId', () => {
  it('extrai o public_id da pasta petfinder com e sem versão', () => {
    expect(
      extractCloudinaryPublicId('https://res.cloudinary.com/demo/image/upload/v1700000000/petfinder/rex.jpg'),
    ).toBe('petfinder/rex');
    expect(
      extractCloudinaryPublicId('https://res.cloudinary.com/demo/image/upload/petfinder/avatar.png'),
    ).toBe('petfinder/avatar');
  });

  it('ignora URLs fora do Cloudinary ou fora da pasta petfinder', () => {
    expect(extractCloudinaryPublicId('https://images.unsplash.com/photo-123')).toBeNull();
    expect(
      extractCloudinaryPublicId('https://res.cloudinary.com/demo/image/upload/v1/outra/foto.jpg'),
    ).toBeNull();
    expect(extractCloudinaryPublicId('invalida')).toBeNull();
  });
});
