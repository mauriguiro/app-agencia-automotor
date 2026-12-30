const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|avif|heic|heif|bmp)$/i;

export function isImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  if (file.name && IMAGE_EXT_REGEX.test(file.name)) return true;
  return false;
}

/**
 * Compresses and resizes a photo client-side before uploading so mobile camera
 * photos (4-12 MB) shrink to ~200-400 KB and never hit Vercel's 4.5 MB limit.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1600,
  quality = 0.82
): Promise<File> {
  // Keep animated GIFs untouched if already reasonably sized
  if (file.type === 'image/gif' && file.size <= 2.5 * 1024 * 1024) {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo decodificar la imagen'));
      el.src = objectUrl;
    });

    const origW = img.naturalWidth || img.width;
    const origH = img.naturalHeight || img.height;
    if (!origW || !origH) return file;

    // Skip re-encoding if already small and within max dimensions
    if (
      file.size <= 350 * 1024 &&
      origW <= maxDimension &&
      origH <= maxDimension &&
      ['image/jpeg', 'image/webp', 'image/png'].includes(file.type)
    ) {
      return file;
    }

    const scale = Math.min(1, maxDimension / Math.max(origW, origH));
    const targetW = Math.max(1, Math.round(origW * scale));
    const targetH = Math.max(1, Math.round(origH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    // Fill white background for transparent PNGs converted to JPEG
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality)
    );
    if (!blob) return file;

    // If compression somehow produced a bigger file and original is safe (< 3 MB), keep original
    if (blob.size >= file.size && file.size <= 3 * 1024 * 1024 && file.type.startsWith('image/')) {
      return file;
    }

    const baseName = (file.name || 'foto').replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.jpg`, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
