import { Prisma } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import multer from 'multer';
import { AppError } from '../errors/AppError';

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      error: error.message,
      details: error.details
    });
    return;
  }

  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      res.status(StatusCodes.REQUEST_TOO_LONG).json({
        error: 'Arquivo muito grande. O limite máximo é de 5 MB.'
      });
      return;
    }

    res.status(StatusCodes.BAD_REQUEST).json({
      error: 'Falha ao processar o arquivo enviado.'
    });
    return;
  }

  if (error instanceof SyntaxError && 'status' in error && (error as { status?: number }).status === 400) {
    res.status(StatusCodes.BAD_REQUEST).json({
      error: 'JSON inválido no corpo da requisição.'
    });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      res.status(StatusCodes.CONFLICT).json({
        status: 'error',
        message: 'Já existe um registro com este valor único'
      });
      return;
    }

    if (error.code === 'P2003') {
      res.status(StatusCodes.BAD_REQUEST).json({
        error: 'Referência inválida para registro relacionado'
      });
      return;
    }

    if (error.code === 'P2025') {
      res.status(StatusCodes.NOT_FOUND).json({
        status: 'error',
        message: 'Registro não encontrado'
      });
      return;
    }
  }

  console.error(error);

  res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
    error: 'Erro interno do servidor'
  });
};