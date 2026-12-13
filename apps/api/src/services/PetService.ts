import { StatusCodes } from 'http-status-codes';
import { AppError } from '../errors/AppError';
import { PetRepository } from '../repositories/PetRepository';
import { UserRepository } from '../repositories/UserRepository';
import { CreatePetDTO, Paginated, Pagination, PetCreate, PetResponse, UpdatePetDTO } from '../types';
import { UploadService } from './UploadService';

export class PetService {
  private repository: PetRepository;
  private userRepository: UserRepository;
  private uploadService: UploadService;

  constructor(
    repository: PetRepository = new PetRepository(),
    userRepository: UserRepository = new UserRepository(),
    uploadService: UploadService = new UploadService()
  ) {
    this.repository = repository;
    this.userRepository = userRepository;
    this.uploadService = uploadService;
  }

  async findAll(pagination?: Pagination): Promise<Paginated<PetResponse>> {
    return this.repository.findAll(pagination);
  }

  async findById(id: string, requesterId: string): Promise<PetResponse> {
    const pet = await this.repository.findById(id);

    if (!pet) {
      throw new AppError('Pet não encontrado', StatusCodes.NOT_FOUND);
    }

    if (!requesterId || pet.userId !== requesterId) {
      throw new AppError('Você não tem permissão para acessar este pet', StatusCodes.FORBIDDEN);
    }

    return pet;
  }

  async create(data: CreatePetDTO): Promise<PetResponse> {
    return this.repository.create(data as PetCreate);
  }

  async update(id: string, data: UpdatePetDTO, requesterId: string): Promise<PetResponse> {
    const pet = await this.repository.findById(id);

    if (!pet) {
      throw new AppError('Pet não encontrado', StatusCodes.NOT_FOUND);
    }

    if (pet.userId !== requesterId) {
      throw new AppError('Você não tem permissão para alterar este pet', StatusCodes.FORBIDDEN);
    }

    const updated = await this.repository.update(id, data);

    if (pet.image && data.image && data.image !== pet.image) {
      await this.uploadService.deleteOwnedImageByUrl(pet.image, requesterId);
    }

    return updated;
  }

  async delete(id: string, requesterId: string): Promise<void> {
    const pet = await this.repository.findById(id);

    if (!pet) {
      throw new AppError('Pet não encontrado', StatusCodes.NOT_FOUND);
    }

    if (pet.userId !== requesterId) {
      throw new AppError('Você não tem permissão para remover este pet', StatusCodes.FORBIDDEN);
    }

    await this.repository.delete(id);

    if (pet.image) {
      await this.uploadService.deleteOwnedImageByUrl(pet.image, requesterId);
    }
  }

  async findByUserId(userId: string, pagination?: Pagination): Promise<Paginated<PetResponse>> {
    const user = await this.userRepository.findById(userId);

    if (!user) {
      throw new AppError('Usuário não encontrado', StatusCodes.NOT_FOUND);
    }

    return this.repository.findByUserId(userId, pagination);
  }
}