import { Router } from 'express';
import { UserController } from '../controllers/UserController';
import { validate } from '../middlewares/validate';
import { lockDemoAccount, lockDemoCredentials } from '../middlewares/demoAccount';
import { authLimiter } from '../middlewares/rateLimit';
import { changePasswordSchema, deleteUserSchema, updateUserSchema } from '../schemas/user.schema';

const router = Router();
const userController = new UserController();

/**
 * @swagger
 * /api/users/change-password:
 *   post:
 *     tags:
 *       - Usuários
 *     summary: Troca a senha do usuário logado
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 format: password
 *               newPassword:
 *                 type: string
 *                 format: password
 *     responses:
 *       204:
 *         description: Senha alterada com sucesso
 *       400:
 *         description: Conta sem senha (login Google) ou dados inválidos
 *       401:
 *         description: Senha atual incorreta
 */
router.post('/change-password', lockDemoAccount, authLimiter, validate(changePasswordSchema), userController.changePassword);

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     tags:
 *       - Usuários
 *     summary: Busca os dados da própria conta pelo ID
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Usuário encontrado
 *       401:
 *         description: Não autorizado
 *       403:
 *         description: Acesso negado à conta de outro usuário
 *       404:
 *         description: Usuário não encontrado
 */
router.get('/:id', userController.findById);

/**
 * @swagger
 * /api/users/{id}:
 *   put:
 *     tags:
 *       - Usuários
 *     summary: Atualiza um usuário
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: João Silva
 *               email:
 *                 type: string
 *                 format: email
 *                 example: joao@email.com
 *               whatsapp:
 *                 type: string
 *                 example: "11999999999"
 *               instagram:
 *                 type: string
 *                 example: "@joaosilva"
 *               contactPreference:
 *                 type: string
 *                 enum: [WHATSAPP, INSTAGRAM]
 *                 example: "WHATSAPP"
 *               avatar:
 *                 type: string
 *                 example: "https://exemplo.com/avatar.jpg"
 *     responses:
 *       200:
 *         description: Usuário atualizado com sucesso
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Usuário não encontrado
 */
router.put('/:id', lockDemoCredentials, validate(updateUserSchema), userController.update);

/**
 * @swagger
 * /api/users/{id}:
 *   delete:
 *     tags:
 *       - Usuários
 *     summary: Remove um usuário
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       204:
 *         description: Usuário removido com sucesso
 *       401:
 *         description: Não autorizado
 *       404:
 *         description: Usuário não encontrado
 */
router.delete('/:id', lockDemoAccount, authLimiter, validate(deleteUserSchema), userController.delete);

export default router; 