import { Post } from '@prisma/client';
import { StatusCodes } from 'http-status-codes';
import { AppError } from '../errors/AppError';
import { PetRepository } from '../repositories/PetRepository';
import { PostRepository } from '../repositories/PostRepository';
import { UserRepository } from '../repositories/UserRepository';
import { CreatePostDTO, Paginated, Pagination, PostFilters, UpdatePostDTO } from '../types';
import { NotificationService } from './NotificationService';

function redactPrivateContacts<T extends { status?: string; sharePhonePublicly?: boolean; user?: { whatsapp?: string | null; instagram?: string | null } }>(
  post: T,
): T {
  if (!post.user) return post;
  const isActive = post.status === 'ACTIVE';
  const showWhatsapp = isActive && post.sharePhonePublicly !== false;
  return {
    ...post,
    user: {
      ...post.user,
      whatsapp: showWhatsapp ? post.user.whatsapp : null,
      instagram: isActive ? post.user.instagram : null,
    },
  };
}

export class PostService {
  private repository: PostRepository;
  private notificationService: NotificationService;
  private userRepository: UserRepository;
  private petRepository: PetRepository;

  constructor(
    repository: PostRepository = new PostRepository(),
    notificationService: NotificationService = new NotificationService(),
    userRepository: UserRepository = new UserRepository(),
    petRepository: PetRepository = new PetRepository()
  ) {
    this.repository = repository;
    this.notificationService = notificationService;
    this.userRepository = userRepository;
    this.petRepository = petRepository;
  }

  async findAll(pagination?: Pagination): Promise<Paginated<Post>> {
    const result = await this.repository.findAll(pagination);
    return {
      ...result,
      data: result.data.map(redactPrivateContacts),
    };
  }

  async findAllWithFilters(filters: PostFilters) {
    const result = await this.repository.findAllWithFilters(filters);
    return {
      ...result,
      posts: result.posts.map(redactPrivateContacts),
    };
  }

  async findById(id: string): Promise<Post> {
    const post = await this.repository.findById(id);

    if (!post) {
      throw new AppError('Post não encontrado', StatusCodes.NOT_FOUND);
    }

    return redactPrivateContacts(post);
  }

  async create(data: CreatePostDTO): Promise<Post> {
    if (data.petId) {
      const pet = await this.petRepository.findById(data.petId);
      if (!pet) {
        throw new AppError('Pet não encontrado', StatusCodes.NOT_FOUND);
      }
      if (pet.userId !== data.userId) {
        throw new AppError('Você não tem permissão para publicar um anúncio para este pet', StatusCodes.FORBIDDEN);
      }
    }

    const post = await this.repository.create(data);
    await this.notificationService.notifyNearbyUsers(post.id);
    return post;
  }

  async update(id: string, data: UpdatePostDTO, requesterId: string): Promise<Post> {
    const post = await this.repository.findById(id);

    if (!post) {
      throw new AppError('Post não encontrado', StatusCodes.NOT_FOUND);
    }

    if (post.userId !== requesterId) {
      throw new AppError('Você não tem permissão para alterar este post', StatusCodes.FORBIDDEN);
    }

    // Só a criação notifica a vizinhança. Editar um anúncio (corrigir texto,
    // trocar foto) não pode re-notificar todo mundo do raio a cada save,
    // senão vira spam no sino de quem está por perto.
    return this.repository.update(id, data);
  }

  async delete(id: string, requesterId: string): Promise<void> {
    const post = await this.repository.findById(id);

    if (!post) {
      throw new AppError('Post não encontrado', StatusCodes.NOT_FOUND);
    }

    if (post.userId !== requesterId) {
      throw new AppError('Você não tem permissão para remover este post', StatusCodes.FORBIDDEN);
    }

    await this.repository.delete(id);
  }

  async findByUserId(userId: string, pagination?: Pagination): Promise<Paginated<Post>> {
    const user = await this.userRepository.findById(userId);

    if (!user) {
      throw new AppError('Usuário não encontrado', StatusCodes.NOT_FOUND);
    }

    const result = await this.repository.findByUserId(userId, pagination);
    return {
      ...result,
      data: result.data.map(redactPrivateContacts),
    };
  }

  async findByPetId(petId: string, pagination?: Pagination): Promise<Paginated<Post>> {
    const result = await this.repository.findByPetId(petId, pagination);
    return {
      ...result,
      data: result.data.map(redactPrivateContacts),
    };
  }
} 