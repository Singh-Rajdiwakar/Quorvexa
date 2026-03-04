import { uploadFileByProvider } from '../services/uploadService.js';

export async function uploadFile(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const data = await uploadFileByProvider(req.file);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}
