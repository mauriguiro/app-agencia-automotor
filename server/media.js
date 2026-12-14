import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import { UPLOADS_DIR } from './store.js';

export function isCloudinaryEnabled() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

let configured = false;
function ensureCloudinary() {
  if (!configured && isCloudinaryEnabled()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
}

export async function savePhotoBuffer(vehicleId, file) {
  const originalName = file.originalname || 'foto.jpg';

  if (isCloudinaryEnabled()) {
    ensureCloudinary();
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `autocontrol/${vehicleId}`,
          resource_type: 'image',
          transformation: [{ width: 1600, height: 1200, crop: 'limit', quality: 'auto' }],
        },
        (err, res) => {
          if (err) reject(err);
          else resolve(res);
        }
      );
      stream.end(file.buffer);
    });

    return {
      id: crypto.randomUUID(),
      filename: result.public_id,
      publicId: result.public_id,
      url: result.secure_url,
      originalName,
      uploadedAt: new Date().toISOString(),
    };
  }

  // Local filesystem fallback (dev / PC)
  const ext = path.extname(originalName).toLowerCase() || '.jpg';
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'].includes(ext) ? ext : '.jpg';
  const filename = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${safeExt}`;
  const vehicleDir = path.join(UPLOADS_DIR, vehicleId);
  fs.mkdirSync(vehicleDir, { recursive: true });
  fs.writeFileSync(path.join(vehicleDir, filename), file.buffer);

  return {
    id: crypto.randomUUID(),
    filename,
    publicId: '',
    url: `/uploads/${vehicleId}/${filename}`,
    originalName,
    uploadedAt: new Date().toISOString(),
  };
}

export async function deleteStoredPhoto(vehicleId, photo) {
  if (!photo) return;
  if (photo.publicId && isCloudinaryEnabled()) {
    ensureCloudinary();
    try {
      await cloudinary.uploader.destroy(photo.publicId);
    } catch {
      // ignore cloud cleanup error
    }
    return;
  }

  if (photo.filename && !photo.publicId) {
    const filePath = path.join(UPLOADS_DIR, vehicleId, photo.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}

export async function deleteAllVehiclePhotos(vehicleId, fotos = []) {
  if (isCloudinaryEnabled()) {
    ensureCloudinary();
    for (const f of fotos) {
      if (f.publicId) {
        try {
          await cloudinary.uploader.destroy(f.publicId);
        } catch {
          // ignore
        }
      }
    }
  }
  const vehicleDir = path.join(UPLOADS_DIR, vehicleId);
  if (fs.existsSync(vehicleDir)) {
    fs.rmSync(vehicleDir, { recursive: true, force: true });
  }
}
