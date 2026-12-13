import { describe, it, expect, vi } from 'vitest';
import { PetService } from '../PetService';
import { AppError } from '../../errors/AppError';

function buildDeps() {
  const repository = {
    findById: vi.fn(),
    update: vi.fn(async (id: string, data: any) => ({ id, userId: 'owner', ...data })),
    delete: vi.fn(async () => undefined),
  };
  const userRepository = { findById: vi.fn() };
  const uploadService = { deleteOwnedImageByUrl: vi.fn(async () => undefined) };
  const service = new PetService(repository as any, userRepository as any, uploadService as any);
  return { service, repository, uploadService };
}

describe('PetService ownership', () => {
  it('impede que um usuário acesse o pet de outro por ID', async () => {
    const { service, repository } = buildDeps();
    repository.findById.mockResolvedValue({ id: 'pet1', userId: 'owner' });

    await expect(service.findById('pet1', 'attacker')).rejects.toMatchObject({ statusCode: 403 });
  });

  it('permite que o dono acesse o próprio pet por ID', async () => {
    const { service, repository } = buildDeps();
    repository.findById.mockResolvedValue({ id: 'pet1', userId: 'owner' });

    const pet = await service.findById('pet1', 'owner');
    expect(pet.id).toBe('pet1');
  });

  it('impede que um usuário edite o pet de outro', async () => {
    const { service, repository } = buildDeps();
    repository.findById.mockResolvedValue({ id: 'pet1', userId: 'owner' });

    await expect(
      service.update('pet1', { name: 'hack' } as any, 'attacker')
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('permite que o dono edite o próprio pet e remove imagem antiga substituída', async () => {
    const { service, repository, uploadService } = buildDeps();
    const oldUrl = 'https://res.cloudinary.com/demo/image/upload/v1/petfinder/antiga.jpg';
    const newUrl = 'https://res.cloudinary.com/demo/image/upload/v1/petfinder/nova.jpg';
    repository.findById.mockResolvedValue({ id: 'pet1', userId: 'owner', image: oldUrl });

    await service.update('pet1', { name: 'Rex', image: newUrl } as any, 'owner');

    expect(repository.update).toHaveBeenCalledWith('pet1', { name: 'Rex', image: newUrl });
    expect(uploadService.deleteOwnedImageByUrl).toHaveBeenCalledWith(oldUrl, 'owner');
  });

  it('impede que um usuário apague o pet de outro', async () => {
    const { service, repository } = buildDeps();
    repository.findById.mockResolvedValue({ id: 'pet1', userId: 'owner' });

    await expect(service.delete('pet1', 'attacker')).rejects.toMatchObject({ statusCode: 403 });
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('permite que o dono apague o próprio pet e remove a imagem do Cloudinary', async () => {
    const { service, repository, uploadService } = buildDeps();
    const imgUrl = 'https://res.cloudinary.com/demo/image/upload/v1/petfinder/rex.jpg';
    repository.findById.mockResolvedValue({ id: 'pet1', userId: 'owner', image: imgUrl });

    await service.delete('pet1', 'owner');

    expect(repository.delete).toHaveBeenCalledWith('pet1');
    expect(uploadService.deleteOwnedImageByUrl).toHaveBeenCalledWith(imgUrl, 'owner');
  });

  it('retorna 404 quando o pet não existe', async () => {
    const { service, repository } = buildDeps();
    repository.findById.mockResolvedValue(null);

    await expect(service.update('missing', {} as any, 'owner')).rejects.toBeInstanceOf(AppError);
    await expect(service.update('missing', {} as any, 'owner')).rejects.toMatchObject({ statusCode: 404 });
    await expect(service.delete('missing', 'owner')).rejects.toMatchObject({ statusCode: 404 });
  });
});
