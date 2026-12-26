import { Router } from 'express';
import { CommentController } from '../controllers/CommentController';
import { authMiddleware } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { createCommentSchema } from '../schemas/comment.schema';

const router = Router({ mergeParams: true });
const controller = new CommentController();

/**
 * @swagger
 * /api/posts/{postId}/comments:
 *   get:
 *     tags:
 *       - Comentários
 *     summary: Lista os comentários de um anúncio
 *     parameters:
 *       - in: path
 *         name: postId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lista de comentários
 *       404:
 *         description: Anúncio não encontrado
 */
router.get('/', controller.findByPostId);

/**
 * @swagger
 * /api/posts/{postId}/comments:
 *   post:
 *     tags:
 *       - Comentários
 *     summary: Publica um comentário em um anúncio
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: postId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - text
 *             properties:
 *               text:
 *                 type: string
 *     responses:
 *       201:
 *         description: Comentário criado
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Anúncio não encontrado
 */
router.post('/', authMiddleware, validate(createCommentSchema), controller.create);

/**
 * @swagger
 * /api/posts/{postId}/comments/{commentId}:
 *   delete:
 *     tags:
 *       - Comentários
 *     summary: Remove um comentário (autor do comentário ou dono do anúncio)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: postId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Comentário removido
 *       401:
 *         description: Não autorizado
 *       403:
 *         description: Sem permissão para remover este comentário
 *       404:
 *         description: Anúncio ou comentário não encontrado
 */
router.delete('/:commentId', authMiddleware, controller.delete);

export default router;
