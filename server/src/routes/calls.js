import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.js';
import * as callsController from '../controllers/callsController.js';

const router = Router();

router.get('/history', authMiddleware, callsController.getHistory);
router.post('/start', authMiddleware, callsController.start);
router.post('/:callId/accept', authMiddleware, callsController.accept);
router.post('/:callId/decline', authMiddleware, callsController.decline);
router.post('/:callId/end', authMiddleware, callsController.end);

export default router;
