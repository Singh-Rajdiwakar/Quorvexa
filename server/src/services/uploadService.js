import fs from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import env from '../config/env.js';

let cloudinaryConfigured = false;

function configureCloudinary() {
  if (cloudinaryConfigured) return;
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
    secure: true
  });
  cloudinaryConfigured = true;
}

function isCloudinaryEnabled() {
  return (
    env.uploadProvider === 'cloudinary' &&
    Boolean(env.cloudinaryCloudName) &&
    Boolean(env.cloudinaryApiKey) &&
    Boolean(env.cloudinaryApiSecret)
  );
}

function fileMetaFromUpload(file) {
  return {
    mimeType: file.mimetype,
    size: file.size,
    name: file.originalname
  };
}

export async function uploadFileByProvider(file) {
  if (!file) throw new Error('No file provided');

  if (isCloudinaryEnabled()) {
    configureCloudinary();
    const response = await cloudinary.uploader.upload(path.resolve(file.path), {
      folder: 'quorvexa',
      resource_type: 'auto'
    });
    await fs.unlink(file.path).catch(() => {});

    return {
      ...fileMetaFromUpload(file),
      provider: 'cloudinary',
      url: response.secure_url
    };
  }

  return {
    ...fileMetaFromUpload(file),
    provider: 'local',
    url: `/uploads/${file.filename}`
  };
}
