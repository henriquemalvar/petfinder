import { describe, expect, it, vi } from 'vitest';
import { CommentService } from '../CommentService';

function buildDeps() {
  const repository = {
    findByPostId: vi.fn(),
    create: vi.fn(),
    findById: vi.fn(),
    delete: vi.fn(async () => undefined),
  };
  const postRepository = {
    findById: vi.fn(),
  };
  const service = new CommentService(repository as any, postRepository as any);
  return { service, repository, postRepository };
}

describe('CommentService.delete', () => {
  it('permite que o autor exclua o próprio comentário', async () => {
    const { service, repository, postRepository } = buildDeps();
    postRepository.findById.mockResolvedValue({ id: 'p1', userId: 'post-owner' });
    repository.findById.mockResolvedValue({ id: 'c1', postId: 'p1', userId: 'author' });

    await service.delete('p1', 'c1', 'author');

    expect(repository.delete).toHaveBeenCalledWith('c1');
  });

  it('permite que o dono do anúncio exclua comentário de terceiro', async () => {
    const { service, repository, postRepository } = buildDeps();
    postRepository.findById.mockResolvedValue({ id: 'p1', userId: 'post-owner' });
    repository.findById.mockResolvedValue({ id: 'c1', postId: 'p1', userId: 'other' });

    await service.delete('p1', 'c1', 'post-owner');

    expect(repository.delete).toHaveBeenCalledWith('c1');
  });

  it('impede que terceiro exclua comentário de outro usuário', async () => {
    const { service, repository, postRepository } = buildDeps();
    postRepository.findById.mockResolvedValue({ id: 'p1', userId: 'post-owner' });
    repository.findById.mockResolvedValue({ id: 'c1', postId: 'p1', userId: 'author' });

    await expect(service.delete('p1', 'c1', 'intruso')).rejects.toMatchObject({ statusCode: 403 });
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('retorna 404 quando o comentário não pertence ao post informado', async () => {
    const { service, repository, postRepository } = buildDeps();
    postRepository.findById.mockResolvedValue({ id: 'p1', userId: 'post-owner' });
    repository.findById.mockResolvedValue({ id: 'c1', postId: 'p2', userId: 'author' });

    await expect(service.delete('p1', 'c1', 'author')).rejects.toMatchObject({ statusCode: 404 });
    expect(repository.delete).not.toHaveBeenCalled();
  });
});
