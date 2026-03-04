import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.js';
import { adminMiddleware } from '../middlewares/admin.js';
import * as adminController from '../controllers/adminController.js';

const router = Router();

router.get('/reports', authMiddleware, adminMiddleware, adminController.listReports);
router.patch('/reports/:reportId', authMiddleware, adminMiddleware, adminController.updateReport);
router.post('/users/:userId/ban', authMiddleware, adminMiddleware, adminController.banUser);
router.post('/users/:userId/unban', authMiddleware, adminMiddleware, adminController.unbanUser);

export default router;
