import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.js';
import * as notificationsController from '../controllers/notificationsController.js';

const router = Router();

router.get('/push/public-key', notificationsController.getPublicKey);
router.post('/push/subscribe', authMiddleware, notificationsController.subscribe);
router.post('/push/unsubscribe', authMiddleware, notificationsController.unsubscribe);
router.post('/push/test', authMiddleware, notificationsController.sendTest);

export default router;
