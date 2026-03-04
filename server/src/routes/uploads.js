import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { uploadFile } from '../controllers/uploadsController.js';
import { authMiddleware } from '../middlewares/auth.js';

const router = Router();
const uploadsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    cb(null, `${Date.now()}-${randomUUID()}${ext}`);
  }
});
const upload = multer({ storage });

router.post('/', authMiddleware, upload.single('file'), uploadFile);

export default router;
