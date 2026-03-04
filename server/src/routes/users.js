import { Router } from 'express';
import * as usersController from '../controllers/usersController.js';
import { authMiddleware } from '../middlewares/auth.js';

const router = Router();

router.get('/me', authMiddleware, usersController.getMe);
router.get('/search', authMiddleware, usersController.searchUsers);
router.get('/me/export', authMiddleware, usersController.exportMyData);
router.patch('/me', authMiddleware, usersController.updateProfile);
router.patch('/me/privacy', authMiddleware, usersController.updatePrivacy);
router.patch('/me/notifications', authMiddleware, usersController.updateNotifications);
router.delete('/me', authMiddleware, usersController.deleteMyAccount);
router.post('/:userId/block', authMiddleware, usersController.blockUser);
router.post('/:userId/unblock', authMiddleware, usersController.unblockUser);
router.post('/:userId/report', authMiddleware, usersController.reportUser);

export default router;
