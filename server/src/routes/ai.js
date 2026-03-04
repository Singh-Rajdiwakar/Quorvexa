import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.js';
import * as aiController from '../controllers/aiController.js';

const router = Router();

router.get('/:chatId/replies', authMiddleware, aiController.replySuggestions);
router.get('/:chatId/summary', authMiddleware, aiController.summarize);

export default router;
