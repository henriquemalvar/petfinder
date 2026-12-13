import { StatusCodes } from 'http-status-codes';
import { AppError } from '../errors/AppError';
import { CommentRepository, CommentWithAuthor } from '../repositories/CommentRepository';
import { PostRepository } from '../repositories/PostRepository';

export class CommentService {
  private repository: CommentRepository;
  private postRepository: PostRepository;

  constructor(
    repository: CommentRepository = new CommentRepository(),
    postRepository: PostRepository = new PostRepository()
  ) {
    this.repository = repository;
    this.postRepository = postRepository;
  }

  private async findPostOrFail(postId: string) {
    const post = await this.postRepository.findById(postId);

    if (!post) {
      throw new AppError('Post não encontrado', StatusCodes.NOT_FOUND);
    }

    return post;
  }

  async findByPostId(postId: string): Promise<CommentWithAuthor[]> {
    await this.findPostOrFail(postId);

    return this.repository.findByPostId(postId);
  }

  async create(postId: string, userId: string, text: string): Promise<CommentWithAuthor> {
    await this.findPostOrFail(postId);

    return this.repository.create(postId, userId, text);
  }

  async delete(postId: string, commentId: string, requesterId: string): Promise<void> {
    const post = await this.findPostOrFail(postId);
    const comment = await this.repository.findById(commentId);

    if (!comment || comment.postId !== postId) {
      throw new AppError('Comentário não encontrado', StatusCodes.NOT_FOUND);
    }

    if (comment.userId !== requesterId && post.userId !== requesterId) {
      throw new AppError('Você não tem permissão para remover este comentário', StatusCodes.FORBIDDEN);
    }

    await this.repository.delete(commentId);
  }
}
