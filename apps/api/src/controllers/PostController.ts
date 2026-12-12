import { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { PostService } from '../services/PostService';
import { CreatePostDTO, PostFilters, UpdatePostDTO } from '../types';

export class PostController {
  private postService: PostService;

  constructor() {
    this.postService = new PostService();
  }

  create = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const postData: CreatePostDTO = {
        ...req.body,
        userId: req.user.id
      };
      const post = await this.postService.create(postData);
      res.status(StatusCodes.CREATED).json(post);
    } catch (error) {
      next(error);
    }
  };

  findAll = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const posts = await this.postService.findAll({
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
      });
      res.status(StatusCodes.OK).json(posts);
    } catch (error) {
      next(error);
    }
  };

  findAllWithFilters = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = (res.locals.validatedQuery ?? req.query) as PostFilters;
      const filters: PostFilters = {
        type: validated.type,
        status: validated.status,
        location: validated.location,
        petType: validated.petType,
        petGender: validated.petGender,
        petSize: validated.petSize,
        userId: validated.userId,
        search: validated.search,
        page: validated.page ? Number(validated.page) : undefined,
        limit: validated.limit ? Number(validated.limit) : undefined
      };

      const result = await this.postService.findAllWithFilters(filters);
      res.status(StatusCodes.OK).json(result);
    } catch (error) {
      next(error);
    }
  };

  findById = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const post = await this.postService.findById(id);
      res.status(StatusCodes.OK).json(post);
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const postData: UpdatePostDTO = req.body;
      const post = await this.postService.update(id, postData, req.user.id);
      res.status(StatusCodes.OK).json(post);
    } catch (error) {
      next(error);
    }
  };

  patch = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const postData: Partial<UpdatePostDTO> = req.body;
      const post = await this.postService.update(id, postData, req.user.id);
      res.status(StatusCodes.OK).json(post);
    } catch (error) {
      next(error);
    }
  };

  delete = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      await this.postService.delete(id, req.user.id);
      res.status(StatusCodes.NO_CONTENT).send();
    } catch (error) {
      next(error);
    }
  };

  findByUserId = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = String(req.params.userId);
      const posts = await this.postService.findByUserId(userId, {
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
      });
      res.status(StatusCodes.OK).json(posts);
    } catch (error) {
      next(error);
    }
  };

  findByPetId = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const petId = String(req.params.petId);
      const posts = await this.postService.findByPetId(petId, {
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
      });
      res.status(StatusCodes.OK).json(posts);
    } catch (error) {
      next(error);
    }
  };
} 