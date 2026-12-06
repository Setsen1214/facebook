// Browser-side re-encode before upload (AC-M1-31): longest side at most 1600 px, JPEG,
// at most 1.5 MB. Drawing to a canvas drops EXIF (GPS, camera) metadata. The server still
// checks size, type and magic bytes; this only saves bandwidth and strips metadata.

export const MAX_SIDE_PX = 1600;
export const MAX_BYTES = 1.5 * 1024 * 1024;
const QUALITIES = [0.9, 0.8, 0.7, 0.6, 0.5];

/** Target size that keeps the aspect ratio and fits in `max` x `max`. */
export function fitWithin(width: number, height: number, max = MAX_SIDE_PX) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

function toBlob(canvas: HTMLCanvasElement, quality: number, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Re-encodes an image file within the limits, as JPEG by default (WebP for the teen-media
 * bucket, M5). Throws if the browser cannot decode it or cannot encode the type.
 */
export async function compressImage(file: Blob, type: "image/jpeg" | "image/webp" = "image/jpeg"): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const size = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("image-compress: no 2d context");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();
  for (const q of QUALITIES) {
    const blob = await toBlob(canvas, q, type);
    if (blob && blob.type !== type) throw new Error("image-compress: type not supported");
    if (blob && blob.size <= MAX_BYTES) return blob;
  }
  throw new Error("image-compress: too large");
}
