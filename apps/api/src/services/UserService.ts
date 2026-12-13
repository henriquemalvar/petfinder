import * as bcrypt from 'bcryptjs';
import { StatusCodes } from 'http-status-codes';
import { AppError } from '../errors/AppError';
import { UserRepository } from '../repositories/UserRepository';
import { CreateUserDTO, UpdateUserDTO, UserResponse } from '../types';
import { UploadService } from './UploadService';

export class UserService {
  private repository: UserRepository;
  private uploadService: UploadService;

  constructor(
    repository: UserRepository = new UserRepository(),
    uploadService: UploadService = new UploadService()
  ) {
    this.repository = repository;
    this.uploadService = uploadService;
  }

  async findAll(): Promise<UserResponse[]> {
    const users = await this.repository.findAll();
    return users.map(user => {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
  }

  async create(data: CreateUserDTO): Promise<UserResponse> {
    const email = data.email.trim().toLowerCase();
    const userExists = await this.repository.findByEmail(email);

    if (userExists) {
      throw new AppError('Email já está em uso', 409);
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const user = await this.repository.create({
      ...data,
      email,
      password: hashedPassword
    });

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async findById(id: string, requesterId: string): Promise<UserResponse> {
    if (!requesterId || id !== requesterId) {
      throw new AppError('Você não tem permissão para acessar esta conta', StatusCodes.FORBIDDEN);
    }

    const user = await this.repository.findById(id);

    if (!user) {
      throw new AppError('Usuário não encontrado', StatusCodes.NOT_FOUND);
    }

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async update(id: string, data: UpdateUserDTO, requesterId: string): Promise<UserResponse> {
    if (id !== requesterId) {
      throw new AppError('Você não tem permissão para alterar esta conta', StatusCodes.FORBIDDEN);
    }

    const user = await this.repository.findById(id);

    if (!user) {
      throw new AppError('Usuário não encontrado', StatusCodes.NOT_FOUND);
    }

    const updateData: UpdateUserDTO = { ...data };
    delete updateData.password;
    delete updateData.googleId;

    if (updateData.email) {
      updateData.email = updateData.email.trim().toLowerCase();
      const userWithEmail = await this.repository.findByEmail(updateData.email);
      if (userWithEmail && userWithEmail.id !== id) {
        throw new AppError('Email já está em uso', StatusCodes.CONFLICT);
      }
    }

    const updatedUser = await this.repository.update(id, updateData);

    if (user.avatar && updateData.avatar && updateData.avatar !== user.avatar) {
      await this.uploadService.deleteOwnedImageByUrl(user.avatar, requesterId);
    }

    const { password, ...userWithoutPassword } = updatedUser;
    return userWithoutPassword;
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.repository.findById(userId);

    if (!user) {
      throw new AppError('Usuário não encontrado', StatusCodes.NOT_FOUND);
    }

    // Conta criada só via Google não tem senha para conferir.
    if (!user.password) {
      throw new AppError(
        'Sua conta usa login com Google e não possui senha cadastrada.',
        StatusCodes.BAD_REQUEST,
      );
    }

    const matches = await bcrypt.compare(currentPassword, user.password);
    if (!matches) {
      throw new AppError('Senha atual incorreta', StatusCodes.UNAUTHORIZED);
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await this.repository.update(userId, { password: hashed });
  }

  async delete(id: string, requesterId: string, password?: string): Promise<void> {
    if (id !== requesterId) {
      throw new AppError('Você não tem permissão para remover esta conta', StatusCodes.FORBIDDEN);
    }

    const user = await this.repository.findById(id);

    if (!user) {
      throw new AppError('Usuário não encontrado', StatusCodes.NOT_FOUND);
    }

    // Exclusão é irreversível (cascata em pets, posts, comentários). Para
    // contas com senha, exige confirmação por senha, protegendo contra uma
    // sessão sequestrada. Contas só-Google não têm senha: o JWT válido mais
    // a confirmação explícita na UI são a barreira.
    if (user.password) {
      if (!password) {
        throw new AppError('Confirme sua senha para excluir a conta', StatusCodes.BAD_REQUEST);
      }
      const matches = await bcrypt.compare(password, user.password);
      if (!matches) {
        throw new AppError('Senha incorreta', StatusCodes.UNAUTHORIZED);
      }
    }

    await this.repository.delete(id);

    if (user.avatar) {
      await this.uploadService.deleteOwnedImageByUrl(user.avatar, requesterId);
    }
  }
} 