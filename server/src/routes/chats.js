import { Router } from 'express';
import * as chatsController from '../controllers/chatsController.js';
import { authMiddleware } from '../middlewares/auth.js';

const router = Router();

router.get('/', authMiddleware, chatsController.getChats);
router.post('/dm', authMiddleware, chatsController.createDm);
router.post('/group', authMiddleware, chatsController.createGroup);
router.patch('/:chatId/archive', authMiddleware, chatsController.archive);
router.get('/:chatId/media', authMiddleware, chatsController.media);
router.post('/:chatId/members', authMiddleware, chatsController.addMember);
router.delete('/:chatId/members/:memberId', authMiddleware, chatsController.removeMember);
router.patch('/:chatId/members/:memberId/role', authMiddleware, chatsController.updateMemberRole);

export default router;
