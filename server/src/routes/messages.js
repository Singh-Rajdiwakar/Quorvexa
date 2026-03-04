import { Router } from 'express';
import * as messagesController from '../controllers/messagesController.js';
import { authMiddleware } from '../middlewares/auth.js';

const router = Router();

router.get('/:chatId', authMiddleware, messagesController.getMessages);
router.get('/:chatId/search', authMiddleware, messagesController.search);
router.post('/:chatId', authMiddleware, messagesController.sendMessage);
router.post('/:chatId/seen', authMiddleware, messagesController.seen);
router.post('/:chatId/delivered', authMiddleware, messagesController.delivered);

export default router;
