import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.js';
import * as storiesController from '../controllers/storiesController.js';

const router = Router();

router.get('/feed', authMiddleware, storiesController.feed);
router.post('/', authMiddleware, storiesController.create);
router.post('/:storyId/view', authMiddleware, storiesController.view);
router.delete('/:storyId', authMiddleware, storiesController.remove);

export default router;
